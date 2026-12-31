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
    {
      title:t('长白山与延吉|Changbai & Yanji'), region:t('吉林，中国|Jilin, China'),
      intro:t('沿着松花江追一场雾凇，在天池看雪，去延吉赶早市。|Follow the frost to Heaven Lake and wake up with Yanji’s morning market.'),
      date:'2026-12-11', photos:['winter','snow','blue','clouds'].map(id=>photos[id]),
      days:changbai.map(day=>({
        title:t(day.title),hotel:t(day.hotel),meals:t(day.meals),tip:t(day.tip),
        stops:day.stops.map(s=>({...s,name:t(s.name),note:s.note?t(s.note):'',place:s.place?t(s.place):''}))
      }))
    },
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
