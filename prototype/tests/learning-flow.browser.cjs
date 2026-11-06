// Requires the local nginx test origin on 18752 proxying /api/ to 18753.
// This script starts its own ephemeral H2 backend. No production credentials are read.
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const {spawn} = require('node:child_process');
const {randomUUID} = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const net = require('node:net');
const {setTimeout: delay} = require('node:timers/promises');

const base='http://127.0.0.1:18752';
const suffix=randomUUID();
const email='student-'+suffix+'@peerup.test';
const password=randomUUID();
const admin='admin-'+suffix+'@peerup.test';
const root=path.resolve(__dirname,'../..');
const shots=path.resolve(__dirname,'../qa/audit');

async function api(route, body, token, method='POST') {
  const res=await fetch(base+'/api/v1'+route,{method, headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})}, body:JSON.stringify(body)});
  assert.ok(res.ok, route+' '+res.status);
  return res.status===204 ? null : res.json();
}

async function test() {
  fs.mkdirSync(shots,{recursive:true});
  let mailText='';
  const smtp=net.createServer(socket=>{
    socket.write('220 localhost test SMTP\r\n');
    let data=false, lines='';
    socket.on('data',chunk=>{
      lines+=chunk;
      let next;
      while ((next=lines.indexOf('\r\n'))>=0) {
        const line=lines.slice(0,next);lines=lines.slice(next+2);
        if(data && line!=='.'){mailText+=line+'\n';continue;}
        if(data){data=false;socket.write('250 ok\r\n');continue;}
        if(line==='DATA'){data=true;socket.write('354 send\r\n');}
        else if(line==='QUIT'){socket.end('221 bye\r\n');}
        else socket.write('250 localhost\r\n');
      }
    });
  });
  await new Promise((ok,fail)=>smtp.once('error',fail).listen(0,'127.0.0.1',ok));
  const java=spawn(path.join(process.env.JAVA_HOME,'bin','java'),['-jar','target/peerup-backend-0.0.1-SNAPSHOT.jar',
    '--spring.profiles.active=default','--spring.datasource.url=jdbc:h2:mem:audit-'+suffix,'--server.address=127.0.0.1','--server.port=18753','--app.cors.allowed-origins='+base,
    '--spring.mail.host=127.0.0.1','--spring.mail.port='+smtp.address().port,'--peerup.recovery.from=service@peerup.test'],
    {cwd:path.join(root,'backend'),windowsHide:true,stdio:'ignore',env:{...process.env,SUPERADMIN_EMAIL:admin,SUPERADMIN_PASSWORD:password}});
  let browser;
  try {
    let ready=false;
    for(let i=0;i<90;i++){
      if(java.exitCode!==null)throw Error('Isolated backend exited');
      try {ready=(await fetch('http://127.0.0.1:18753/actuator/health')).ok;}catch{}
      if(ready)break;
      await delay(1000);
    }
    assert.ok(ready);
    const owner=await api('/auth/login',{email:admin,password});
    const mentor=await api('/auth/register',{displayName:'Тестовый ментор',email:'mentor-'+suffix+'@peerup.test',password});
    await api('/admin/users/'+mentor.user.id+'/role',{role:'MENTOR'},owner.token,'PATCH');
    await api('/mentor/profile',{bio:'Учебный профиль тестовой среды.',languages:'RU / UZ',expertiseChapters:[2],achievements:[],certificates:[]},mentor.token,'PATCH');
    await api('/mentor/slots',{startsAt:new Date(Math.floor(Date.now()/60000)*60000+86400000).toISOString(),durationMinutes:45},mentor.token);
    browser=await chromium.launch({executablePath:process.env.CHROME_PATH});
    const context=await browser.newContext({viewport:{width:390,height:844}});
    let page=await context.newPage();
    const events=[];
    await page.exposeFunction('receiveAuditEvent',e=>events.push(e));
    await page.addInitScript(()=>window.addEventListener('peerup:analytics',e=>window.receiveAuditEvent(e.detail)));
    await page.goto(base+'/ask-topic/2.4');
    await page.locator('.access-card .cta').click();
    await page.locator('button.auth-switch').click();
    await page.setViewportSize({width:320,height:844});
    assert.equal(await page.locator('.auth-card input[required]').count(),3);
    assert.equal(await page.locator('#auth-password').getAttribute('aria-describedby'),'password-rules');
    await page.screenshot({path:path.join(shots,'registration-320.png'),fullPage:true});
    await page.locator('#auth-name').fill('Тестовый студент');
    await page.locator('#auth-email').fill(email);
    await page.locator('#auth-password').fill(password);
    await page.locator('form .cta').click();
    await page.waitForSelector('#ask-section');
    assert.equal(await page.locator('#ask-section').inputValue(),'2.4');
    await page.locator('#ask-text').fill('Как найти медиану в упорядоченном ряду?');
    await page.locator('.ask-form .cta').click();
    await page.waitForURL('**/question/*');
    assert.equal(await page.locator('.detail-text').innerText(),'Как найти медиану в упорядоченном ряду?');
    await page.goto(base+'/profile');
    await page.locator('[name=faculty]').fill('Экономика');
    await page.getByRole('button',{name:'Сохранить профиль'}).click();
    await page.getByText('Изменения сохранены.').waitFor();
    await page.reload();
    await page.waitForFunction(()=>document.querySelector('[name=faculty]')?.value==='Экономика');
    await page.evaluate(()=>localStorage.clear());
    const booking='/book-lesson/'+mentor.user.id+'/2.4';
    await page.goto(base+booking);
    await page.getByText('Ближайшее свободное время').waitFor();
    await page.screenshot({path:path.join(shots,'lesson-guest.png'),fullPage:true});
    await page.locator('.access-card .cta').click();
    await page.getByRole('link',{name:'Забыли пароль?'}).click();
    await page.locator('#recover-value').fill(email);
    await page.locator('form button').click();
    await page.locator('.auth-card [role=status]').waitFor();
    for(let i=0;i<50 && !mailText.includes('\n\n');i++)await delay(150);
    // JavaMail may wrap UTF-8 text using quoted-printable.
    const decoded=/Content-Transfer-Encoding: base64/i.test(mailText) ? Buffer.from(mailText.split('\n\n').slice(1).join('\n'),'base64').toString('utf8') : mailText;
    const mail=decoded.replace(/=\r?\n/g,'').replaceAll('=3D','=');
    const token=mail.match(/#token=([A-Za-z0-9_-]{43})/)?.[1];
    assert.ok(token,'Test SMTP received the reset link');
    // Webmail commonly opens the link in a separate tab on the same device.
    page=await page.context().newPage();
    await page.exposeFunction('receiveAuditEvent',e=>events.push(e));
    await page.addInitScript(()=>window.addEventListener('peerup:analytics',e=>window.receiveAuditEvent(e.detail)));
    await page.goto(base+'/reset-password#token='+token);
    const newPassword=randomUUID();
    await page.locator('#recover-value').fill(newPassword);
    await page.locator('form button').click();
    await page.getByText('Пароль изменён. Войдите с новым паролем.').waitFor();
    await page.locator('.auth-switch').click();
    await page.locator('#auth-email').fill(email);
    await page.locator('#auth-password').fill(newPassword);
    await page.locator('form button').click();
    await page.waitForURL(base+booking);
    assert.equal(await page.getByLabel('Тема',{exact:true}).inputValue(),'2.4');
    await page.getByRole('button',{name:'Записаться',exact:true}).click();
    await page.getByRole('button',{name:'Отменить запись'}).waitFor();
    for(const e of ['question_submitted','signup_start','signup_success','booking_confirmed'])assert.equal(events.filter(x=>x.event===e).length,1,e);
    assert.ok(events.every(x=>Object.keys(x).join()==='event'));
    assert.equal((await fetch(base+'/mentors/'+mentor.user.id)).status,200);
    const html=await(await fetch(base+'/mentors/'+mentor.user.id)).text();
    assert.ok(html.includes('Учебный профиль тестовой среды.') && !html.includes('@peerup.test'));
    assert.equal((await fetch(base+'/mentors/'+randomUUID())).status,404);
    console.log('Passed registration, education, return to question and mentor, SMTP recovery, confirmed booking, guest SSR, privacy and conversion events.');
  } finally {
    await browser?.close();
    java.kill();
    smtp.close();
  }
}
test().catch(error=>{console.error(error);process.exitCode=1;});
