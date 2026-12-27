// Deliberately tiny, invented conversations. Distinct from the statistical awards fixture.
export function demoTurns(year) {
  const episodes = [
    [
      1,
      'atlas',
      [
        ['user', '先别改代码。我想给地图加一个夜间模式。'],
        ['assistant', '可以跟随系统，也可以按日落时间切换。'],
        ['user', '先跟随系统。别让用户在隧道里找开关。'],
        ['assistant', '我会先检查系统主题切换。'],
      ],
    ],
    [
      4,
      'atlas',
      [
        ['user', '夜间模式切换时，地图会闪白。'],
        ['assistant', '我怀疑是底图重新加载。'],
        ['user', '先别改代码，能不能先复现？'],
        ['result', 'exit 1'],
        ['assistant', '复现了。占位图先画了一帧白色。'],
        ['user', '那就从占位图开始，给我看前后对比。'],
      ],
    ],
    [
      7,
      'paper',
      [
        ['user', 'Design a postcard with a midnight sky.'],
        ['assistant', 'A blue horizon or a star chart?'],
        ['user', 'Try the star chart. Keep the top half empty.'],
      ],
    ],
    [
      10,
      'atlas',
      [
        ['user', '又要发版了。先跑一下夜间模式的回归测试。'],
        ['result', 'exit 0'],
        ['assistant', '这次检查通过。'],
        ['user', '帮忙提交一下。'],
      ],
    ],
  ]
  return episodes.flatMap(([month, project, rows]) =>
    rows.map(([role, text], i) => ({
      agent: 'demo',
      id: 'demo-' + month,
      project,
      role,
      text,
      estimated: false,
      time: new Date(year, month - 1, 10, 14, i).getTime(),
    })),
  )
}
