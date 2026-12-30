// Example times and approximate coordinates are illustrative. Each row becomes an editable stop.
function samples(en) {
  const t = value => value.split('|')[en ? 1 : 0];
  const trip = (title, region, intro, date, gallery, days) => ({
    title:t(title), region:t(region), intro:t(intro), date,
    photos:gallery.map(id=>photos[id]),
    days:days.map(([heading,...entries]) => ({
      title:t(heading), stops:entries.map(([range,place,lat,lng,details]) => {
        const [time,end]=range.split('-');
        return {time,end,name:t(place),note:t(details),lat,lng};
      })
    }))
  });
  return [
    trip('长白山与延吉|Changbai & Yanji','吉林，中国|Jilin, China',
      '沿着松花江追一场雾凇，在天池看雪，去延吉赶早市。|Follow the frost to Heaven Lake and wake up with Yanji’s morning market.',
      '2026-12-11',['winter','snow','blue','clouds'],[
        ['初见二道白河|Into Erdaobaihe',
          ['11:00-12:00','延吉朝阳川机场|Yanji Airport',42.8828,129.4513,'抵达后集合，乘车前往二道白河。|Meet at arrivals for the drive to Erdaobaihe.'],
          ['14:50-15:20','二道白河镇|Erdaobaihe',42.426,128.12,'到镇上放好行李，沿河散步。|Drop off luggage and follow the river.'],
          ['18:30-20:00','山间温泉|Mountain hot springs',42.411,128.112,'带上泳衣，在热气里等天色暗下来。|Pack swimwear for a soak at dusk.'],
          ['20:10-21:10','恩都里夜游|Evening at Enduli',42.418,128.104,'留一小时逛灯火中的街巷。|Spend an hour exploring the illuminated lanes.']],
        ['雾凇与天池|Frost & Heaven Lake',
          ['07:15-08:15','雾凇漂流|Frost on the river',42.447,128.155,'看晨雾在水面散开。|Watch the mist lift from the water.'],
          ['09:25-10:20','长白山北景区|North entrance',42.226,128.101,'在山门换乘景区巴士。|Transfer to the mountain shuttle.'],
          ['11:35-12:20','长白山天池|Heaven Lake',42.018,128.066,'从北坡看火山口湖，开放情况以当日公告为准。|Look across the crater lake if the summit is open.'],
          ['13:40-14:40','长白瀑布与聚龙泉|Waterfall & springs',42.049,128.061,'沿木栈道往返，听雪谷里的瀑布声。|Walk the boardwalk through the snowy valley.']],
        ['穿过雪岭|Across the snowfields',
          ['09:00-10:00','驯鹿园|Reindeer park',42.365,128.258,'沿林间小径慢慢走。|Take the quiet woodland path.'],
          ['11:00-13:30','老里克湖雪岭|Laolike snowfields',42.47,128.55,'备好热饮，留出林间拍照时间。|Bring a hot drink for the forest walk.'],
          ['17:30-19:00','延边大学街区|University district',42.912,129.493,'在招牌亮起时走进延吉。|Arrive as the neon signs light up.']],
        ['延吉的早与晚|A day in Yanji',
          ['06:00-07:00','水上市场|Riverside market',42.914,129.502,'从一碗热汤和米糕开始。|Start with hot soup and rice cakes.'],
          ['09:10-10:40','朝鲜族民俗园|Korean Folk Village',42.879,129.524,'看传统院落与屋檐。|Explore the traditional courtyards.'],
          ['14:00-16:20','延吉西市场|West Market',42.907,129.504,'挑选手信，整理回程行李。|Pick up gifts for the journey home.'],
          ['16:40-19:50','延吉朝阳川机场|Yanji Airport',42.8828,129.4513,'集合返程。|Meet for the flight home.']]
      ]),
    trip('大理到丽江|Dali to Lijiang','云南，中国|Yunnan, China',
      '从洱海边的白墙青瓦，走到雪山脚下的黑龙潭。|From lakeside courtyards to mountain reflections in Black Dragon Pool.',
      '2027-03-16',['lijiang','shuanglang','erhai','dali'],[
        ['苍山脚下|By the Cang Mountains',
          ['09:00-10:30','大理古城南门|South Gate',25.687,100.162,'从城门出发，沿复兴路北行。|Head north along Fuxing Road.'],
          ['14:00-16:00','崇圣寺三塔|Three Pagodas',25.708,100.145,'沿倒影池慢走。|Walk around the reflection pool.']],
        ['洱海环线|Around Erhai',
          ['08:30-10:00','喜洲古镇|Xizhou',25.851,100.126,'试试刚出炉的喜洲粑粑。|Try a fresh Xizhou flatbread.'],
          ['13:00-16:30','双廊|Shuanglang',25.911,100.194,'沿湖畔小巷找一家咖啡馆。|Find a quiet café overlooking the lake.']],
        ['看雪山倒影|Mountain reflections',
          ['11:00-13:00','丽江古城|Lijiang Old Town',26.872,100.234,'沿溪水穿过石板街。|Follow the canals along the stone lanes.'],
          ['15:00-17:00','黑龙潭|Black Dragon Pool',26.89,100.235,'在桥边看玉龙雪山的倒影。|Watch the mountain reflected beside the bridge.']]
      ]),
    trip('京都慢行|Slow Kyoto','京都，日本|Kyoto, Japan',
      '清晨走过八坂塔，傍晚沿着鸭川回家。|Quiet lanes at the Yasaka Pagoda and an evening along the Kamo River.',
      '2026-11-21',['yasaka','kiyomizu','gion','arashiyama'],[
        ['东山小径|Higashiyama lanes',
          ['07:00-08:00','八坂塔|Yasaka Pagoda',34.9985,135.779,'从石板坡道望向五重塔。|Look up the stone-paved slope toward the pagoda.'],
          ['09:00-10:30','清水寺|Kiyomizu-dera',34.9949,135.785,'看层林间的古城屋顶。|See the rooftops through the trees.'],
          ['16:00-18:00','祇园白川|Gion Shirakawa',35.005,135.773,'沿水道散步，保持街巷安静。|Walk quietly alongside the canal.']],
        ['岚山与鸭川|Arashiyama to the Kamo',
          ['08:00-09:30','岚山竹林|Bamboo grove',35.017,135.671,'早起穿过竹林。|Walk through the grove before breakfast.'],
          ['10:00-11:30','渡月桥|Togetsukyo Bridge',35.012,135.678,'从南岸看山间秋色。|Watch the autumn hills from the south bank.'],
          ['17:00-18:00','鸭川三条|Sanjo Bridge',35.009,135.771,'在河岸看天色渐暗。|Catch the last light along the river.']]
      ])
  ];
}
