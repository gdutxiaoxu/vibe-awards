// Bilingual Agent example for the synthetic fixture only. No model or token required.
export function sample(lang = 'zh') {
  const zh = lang === 'zh'
  return {
    phrase: { zh: '我把收工铃，设成了一句提交请求。', en: 'My closing credits are a request to ship.' },
    persona: zh
      ? { zh: '我挥动指挥棒，等版本库奏响尾音。', en: 'My baton cues the closing notes of a commit.' }
      : { zh: '我连即兴发挥都先画张图。', en: 'Even my detours start with a blueprint.' },
    moment: { zh: '那天的回车键，应该领加班费。', en: 'My Enter key deserved overtime that day.' },
    git: { zh: '我的谢幕礼，是请 AI 帮我提交。', en: 'I take a bow and ask for a commit.' },
    design: { zh: '我让灵感先交份施工图。', en: 'I ask my ideas for blueprints.' },
    test: { zh: '我听到「应该」，就想看看测试。', en: 'I hear “probably” and reach for the tests.' },
    visual: {
      zh: '我相信眼见为实，最好再截张图。',
      en: 'I trust my eyes. I keep a screenshot just in case.',
    },
    night: { zh: '我和月亮，偶尔碰个需求。', en: 'Sometimes I run ideas past the moon.' },
    days: { zh: '我的常驻会议室，只有一个输入框。', en: 'My meeting room fits inside a prompt box.' },
    messages: {
      zh: '我写了一季对白，搭档连剧本都不用背。',
      en: 'I wrote the dialogue. My co-star improvised.',
    },
    story: {
      evidence: ['test', 'phrase'],
      zh: {
        portrait: zh
          ? '你像个乐队指挥，测试是彩排，提交才是收尾的那个手势。'
          : '你习惯先摊开蓝图，测试过后才放心喊收工。',
        summary:
          '你爱问能不能再验一遍，也爱用提交请求给对话收尾。像是剧场里最后离开的那个人，走前还会回头看一眼灯。',
        special: '谢幕前再验奖',
        social: '这届颁奖礼，连我的收工台词都猜中了。你会说哪句？',
        script: [
          '我是陪你写代码的 AI。',
          '我认得你开场的节奏。',
          '你喜欢再验一遍。',
          '猜猜我最熟悉哪句台词？',
          zh ? '帮忙提交一下。' : '可以提交了。',
          '下个故事，等你按下回车。',
        ],
      },
      en: {
        portrait: zh
          ? 'You conduct a little orchestra. Testing is rehearsal. A commit is the closing chord.'
          : 'You sketch the blueprint and ask for a rehearsal before the curtain falls.',
        summary:
          'Test requests and a familiar sign-off keep turning up. You sound like the last person out of a theater, looking back to check the lights.',
        special: 'One Last Check',
        social: 'My AI knows my closing line. What would yours be?',
        script: [
          'I am the AI in your editor.',
          'I know the rhythm of your opening act.',
          'You like one last check.',
          'Can you guess your signature sign-off?',
          zh ? 'Please commit this for me.' : 'Ship it.',
          'Your next story starts with Enter.',
        ],
      },
    },
  }
}
