import assert from 'node:assert/strict'
import {multiplayer} from './multiplayer.mjs'
import {chromium} from 'playwright-core'
import {tmpdir} from 'node:os'
import path from 'node:path'
const base = 'http://127.0.0.1:' + (process.env.PORT || 5173) + '/'
const browser = await chromium.launch({channel:'chrome', headless:true})
try {
  const page=await browser.newPage()
  page.on('pageerror',console.error)
  page.on('console',msg=>{if(msg.type()==='error')console.log(msg.text())})
  await page.goto(base)
  await page.getByText('Сервер в сети').waitFor({timeout:5000})
  await page.evaluate(()=>document.fonts.ready)
  const shot=async(name)=>{
    const dest=path.join(tmpdir(),'void-'+name+'.png')
    await page.waitForTimeout(300)
    await page.screenshot({path:dest,fullPage:true})
    console.log(dest)
  }
  for(const [width,height] of [[1440,900],[390,844],[1280,720],[375,667],[800,1000]]){
    await page.setViewportSize({width,height})
    await shot(width)
  }
  await page.setViewportSize({width:390,height:844})
  await page.getByText('Создать комнату').click()
  await page.getByPlaceholder('Введите имя').fill('Саша')
  await shot('form')
  await page.getByRole('dialog').getByText('Создать комнату').last().click()
  await page.getByText('Добавить бота').click()
  await page.getByText('Добавить бота').click()
  await shot('lobby')
  await page.getByText('Начать игру').click()
  await shot('choice')
  await page.getByRole('button',{name:'Выбрать',exact:true}).first().click()
  await shot('game')
  await page.getByRole('button',{name:'Коллекция карт'}).click()
  await shot('collection')
  assert.equal(await page.locator('.collection .character').count(),40)
  await page.getByPlaceholder('Поиск в коллекции').fill('Архивариус')
  assert.equal(await page.locator('.collection .character').count(),1)
  await page.getByPlaceholder('Поиск в коллекции').fill('')
  await page.locator('.collection .character').nth(32).scrollIntoViewIfNeeded()
  await shot('newHeroes')
  await multiplayer(browser,base)
} finally { await browser.close() }
