import assert from 'node:assert/strict'
import {tmpdir} from 'node:os'
import path from 'node:path'

export async function multiplayer(browser,base){
  const pages=await Promise.all([375,390,412].map(width=>browser.newPage({
    viewport:{width,height:820},isMobile:true,hasTouch:true
  })))
  const names=['Лада','Вера','Рома']
  const all=fn=>Promise.all(pages.map(fn))
  const [a,b,c]=pages
  const errors=[]
  for(const p of pages){
    p.setDefaultTimeout(6000)
    p.on('pageerror',e=>errors.push(String(e)))
    p.on('response',r=>{if(r.status()>=400)errors.push(r.url()+' '+r.status())})
  }
  const button=(p,name)=>p.getByRole('button',{name,exact:true})
  const click=(p,name)=>button(p,name).click()
  const submit=p=>p.locator('.entry .primary').click()
  const phase=async title=>{
    await all(p=>p.locator('.gameTitle h2').getByText(title,{exact:true}).waitFor())
    await all(async p=>assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false))
    console.log('3 clients · '+title)
  }
  await all(p=>p.goto(base))
  await click(a,'Создать комнату')
  await a.getByPlaceholder('Введите имя').fill(names[0])
  await a.locator('input[type=password]').fill('тест')
  await submit(a)
  const code=await a.locator('.code').innerText()
  await click(b,'Войти в комнату')
  await b.getByPlaceholder('5 символов').fill(code.toLowerCase())
  await b.getByPlaceholder('Введите имя').fill(names[1])
  await submit(b)
  await b.getByText('Неверный пароль комнаты.').waitFor()
  await b.locator('input[type=password]').fill('тест')
  await submit(b)
  await c.goto(base+'?room='+code)
  await c.getByPlaceholder('Введите имя').fill(names[2])
  await c.locator('input[type=password]').fill('тест')
  await submit(c)
  await phase('Комната ожидания')
  await a.getByText('Рома').waitFor()
  await a.locator('select').first().selectOption('0')
  await b.getByRole('heading',{name:'Мёртвый эфир'}).waitFor()
  await click(a,'Начать игру')
  await phase('Выберите класс')
  await all(p=>button(p,'Выбрать').first().click())
  await phase('Обсуждение')
  await click(a,'Чат и события')
  await a.getByPlaceholder('Сообщение').fill('Проверка чата')
  await click(a,'Отправить')
  await click(a,'Закрыть')
  await click(b,'Чат и события')
  await b.locator('dialog .message').filter({hasText:'Проверка чата'}).waitFor()
  await click(b,'Закрыть')
  await c.reload()
  await phase('Обсуждение')
  await all(p=>p.locator('.hand .btn').click())
  await phase('Кто выбывает?')
  const cast=async(p,name)=>{
    await p.locator('.roster .member').filter({hasText:name}).click()
    await click(p,'Проголосовать')
  }
  await Promise.all([cast(a,names[1]),cast(b,names[0]),cast(c,names[0])])
  await phase('Итоги раунда')
  await a.getByText('Вы стали призраком').waitFor()
  await click(a,'Следующий раунд')
  await phase('Обсуждение')
  await a.locator('.playCard').first().click()
  await a.locator('dialog .member').first().click()
  await a.getByText('Сыграно · Клеймо').waitFor()
  await a.screenshot({path:path.join(tmpdir(),'void-ghost.png'),fullPage:true})
  for(const p of [b,c]){
    await p.locator('.playCard').nth(p===b?0:1).click()
    await p.locator('dialog .member,dialog .primary').first().click()
    await p.getByText(/^Сыграно/).waitFor()
  }
  await all(p=>p.locator('.hand .btn').click())
  await phase('Кто выбывает?')
  await Promise.all([cast(b,names[2]),cast(c,names[1])])
  await phase('Финал игры')
  await a.screenshot({path:path.join(tmpdir(),'void-end.png'),fullPage:true})
  await click(a,'Вернуться в лобби')
  await phase('Комната ожидания')
  await all(async p=>{await click(p,'Выйти из комнаты');await click(p,'Выйти')})
  assert.deepEqual(errors,[])
  console.log('Multiplayer OK')
}
