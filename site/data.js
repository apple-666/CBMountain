// 长白山·延吉 4 日游 核心数据
// 数据版本号 - 每次更新数据时请修改此版本号
const DATA_VERSION = '1.0.0';
// 数据最后更新时间
const DATA_LAST_UPDATED = '2026-12-15 17:00:00';

const tourData = {
    // 基本信息
    info: {
        tourNo: 'DEMO-4D',
        destination: '长白山 + 延吉',
        departure: '上海',
        dates: '2026年12月11日-14日',
        duration: '4天3晚',
        groupSize: 8,
        guide: '示例向导',
        guidePhone: '',
        pickupSign: '冬日旅行团'
    },

    // 航班信息
    flights: {
        departure: {
            flightNo: 'DEMO01',
            airline: '示例航空',
            date: '2026年12月11日',
            departTime: '08:15',
            departLocation: '上海浦东国际机场 T1',
            arriveTime: '11:00',
            arriveLocation: '延吉朝阳川国际机场'
        },
        return: {
            flightNo: 'DEMO02',
            airline: '示例航空',
            date: '2026年12月14日',
            departTime: '19:50',
            departLocation: '延吉朝阳川国际机场',
            arriveTime: '23:00',
            arriveLocation: '上海浦东国际机场 T1'
        }
    },

    // 酒店信息（lat/lng 由 scripts/precompute.js 预计算后写入 route-cache.js，或运行时高德解析）
    hotels: [
        {
            id: 'hotel-1',
            name: '长白山金水鹤温泉国际酒店',
            address: '二道白河镇',
            phone: '',
            rating: null,
            lat: null,
            lng: null,
            city: '延边朝鲜族自治州',
            keywords: ['长白山金水鹤温泉国际酒店', '金水鹤温泉酒店'],
            note: '12月11+12日连住 2 晚 · 四钻 · 占床赠送温泉一次（不泡不退）',
            breakfast: '07:00–09:00',
            spa: '室内温泉+游泳池 18:30–20:00（自备泳装）',
            gym: '14:30–19:30 免费开放',
            days: [1, 2, 3]
        },
        {
            id: 'hotel-2',
            name: '延吉星程酒店',
            address: '延吉市区',
            phone: '',
            rating: null,
            lat: null,
            lng: null,
            city: '延边朝鲜族自治州',
            keywords: ['延吉星程酒店', '星程酒店延吉'],
            note: '12月13日住 1 晚',
            breakfast: '07:00–10:00',
            spa: '',
            gym: '09:00–21:00 免费开放',
            laundry: '洗衣房 24H 免费开放',
            days: [3, 4]
        }
    ],

    // 机场信息
    airports: [
        {
            id: 'airport-pvg',
            name: '上海浦东国际机场 T1',
            nameEn: 'Shanghai Pudong International Airport T1',
            code: 'PVG',
            address: '上海市浦东新区迎宾大道',
            lat: null,
            lng: null,
            city: '上海市',
            keywords: ['上海浦东国际机场T1航站楼', '浦东国际机场T1'],
            note: '去程 12月11日 06:15 集合（T1 航站楼 出发层，值机柜台 待定）；回程 12月14日 23:00 落地',
            days: [1, 4]
        },
        {
            id: 'airport-yinj',
            name: '延吉朝阳川国际机场',
            nameEn: 'Yanji Chaoyangchuan International Airport',
            code: 'YNJ',
            address: '吉林省延边朝鲜族自治州延吉市',
            lat: null,
            lng: null,
            city: '延边朝鲜族自治州',
            keywords: ['延吉朝阳川国际机场'],
            note: '去程 12月11日 11:00 落地，接机牌「冬日旅行团」；回程 12月14日 19:50 起飞',
            days: [1, 4]
        }
    ],

    // 景点 / 市集 / 餐饮 / 体验（marker 按天着色、显示当日序号）
    attractions: [
        // ===== D1 =====
        {
            id: 'attr-enduli',
            name: '长白山恩都里',
            brief: '满族民俗夜游街区，火舞巡游打卡',
            address: '二道白河镇 · 满族民俗国风街区',
            description: '长白山脚下唯一活态满族民俗聚落，满语意为「神灵居住之地」。萨满鼓响、火舞挽风、仙女巡游，冰雪夜幕下的沉浸式氛围；街区融入大量「稻米」元素，是粉丝聚餐、交流、打卡的线下据点。',
            highlights: ['满族民俗街区', '萨满鼓', '火舞', '仙女巡游'],
            lat: null, lng: null,
            city: '延边朝鲜族自治州',
            keywords: ['长白山恩都里', '恩都里满族民俗街区'],
            day: 1,
            order: 1,
            days: [1],
            openingHours: '夜游自由活动 60 分钟',
            duration: '60分钟',
            note: '20:10–21:10（安排在 18:30–20:00 酒店温泉之后）'
        },

        // ===== D2 =====
        {
            id: 'attr-drift',
            name: '长白山雾凇漂流',
            brief: '冬季不冻河道，皮筏漂流约40分钟',
            address: '二道白河镇 · 长白山矿泉水系河道',
            description: '河道冬季不冻，清晨河面升腾薄雾，水汽遇冷凝结，两岸林木挂满洁白雾凇。乘皮筏顺流缓缓前行，全程约四十分钟，水流平缓无需费力划桨；零下二十度的寒冬，沉浸式感受长白山林间独有的静谧与浪漫。',
            highlights: ['晨雾', '两岸雾凇', '皮筏漂流约40分钟', '摄影胜地'],
            lat: null, lng: null,
            city: '延边朝鲜族自治州',
            keywords: ['长白山雾凇漂流', '二道白河雾凇漂流'],
            day: 2,
            order: 1,
            days: [2],
            openingHours: '',
            duration: '约40分钟',
            note: '07:15–08:15 · 出行建议备好防水装备与暖贴'
        },
        {
            id: 'attr-gate',
            name: '长白山北景区山门',
            brief: '北坡入口，换乘摆渡车进景区',
            address: '长白山北景区入口',
            description: '长白山北景区入口，检票后换乘景区环保车进入景区，沿途观赏垂直景观带，一天感受不同的两个季节变幻。门票 + 摆渡车 + 环保车已含。',
            highlights: ['门票+摆渡车已含', '换乘环保车', '垂直景观带'],
            lat: null, lng: null,
            city: '延边朝鲜族自治州',
            keywords: ['长白山北景区山门', '长白山北坡山门', '长白山北景区'],
            day: 2,
            order: 2,
            days: [2],
            openingHours: '',
            duration: '',
            note: '09:25–10:20 到达检票；16:20–17:25 环保车返回山门'
        },
        {
            id: 'attr-tianchi',
            name: '长白山天池 · 天文峰',
            brief: '天池主峰观景点，视当日天气开放',
            address: '长白山北景区主峰 · 海拔 2691 米',
            description: '三百年前火山强烈喷发形成的高山湖泊，登北景区主峰天文峰，欣赏神秘莫测的天池景观，感受一览众山小、世界踩在脚下的感觉。含天池到站车 80 元/人；天池要根据天气情况才能看到，天气环境恶劣会关闭天池景区，届时退还到站车费。',
            highlights: ['海拔2691米', '火山口湖', '天文峰', '倒站车80元已含'],
            lat: null, lng: null,
            city: '延边朝鲜族自治州',
            keywords: ['长白山天池', '长白山北景区天池'],
            day: 2,
            order: 3,
            days: [2],
            openingHours: '11:35–12:20',
            duration: '往返车程及游览约1小时',
            note: '倒站车（吉普车）一车只能乘坐 5-6 人，到天池后记好车牌号及时间'
        },
        {
            id: 'attr-waterfall',
            name: '长白瀑布 · 聚龙泉',
            brief: '东北最大瀑布，聚龙泉温泉群',
            address: '长白山北景区瀑布区',
            description: '落差高达 68 米、有「天水之源」素称的长白瀑布，步行往返游览约 1 小时；观露天温泉群聚龙泉，可尝温泉鸡蛋。',
            highlights: ['落差68米', '聚龙泉', '温泉鸡蛋', '步行往返约1小时'],
            lat: null, lng: null,
            city: '延边朝鲜族自治州',
            keywords: ['长白瀑布', '长白山聚龙泉'],
            day: 2,
            order: 4,
            days: [2],
            openingHours: '13:40–14:40',
            duration: '约1小时',
            note: ''
        },
        {
            id: 'attr-green',
            name: '绿渊潭',
            brief: '碧绿深潭，瀑布松影相映',
            address: '长白山北景区',
            description: '幽深绿谷，碧潭雪松。',
            highlights: ['幽深绿谷', '碧潭雪松'],
            lat: null, lng: null,
            city: '延边朝鲜族自治州',
            keywords: ['绿渊潭', '长白山绿渊潭'],
            day: 2,
            order: 5,
            days: [2],
            openingHours: '15:00–15:30',
            duration: '',
            note: ''
        },
        {
            id: 'attr-pond',
            name: '小天池',
            brief: '雪岭间安静火山湖，人少好拍',
            address: '长白山北景区',
            description: '《雪山飞狐》拍摄基地。',
            highlights: ['《雪山飞狐》拍摄基地'],
            lat: null, lng: null,
            city: '延边朝鲜族自治州',
            keywords: ['长白山小天池', '小天池'],
            day: 2,
            order: 6,
            days: [2],
            openingHours: '15:50–16:20',
            duration: '',
            note: ''
        },
        {
            id: 'attr-market',
            name: '云顶市集 · 长白万巷步行街',
            brief: '山间夜市小吃街，夜逛打卡',
            address: '长白万巷步行街（毗邻稻米驿站）',
            description: '长白山雪季不可错过的烟火聚集地：冰糖葫芦、烤地瓜、粘豆包冒着腾腾热气，各式手作小物、主题文创琳琅满目；暖灯点亮街巷，可顺路打卡稻米驿站。',
            highlights: ['冰糖葫芦', '烤地瓜', '粘豆包', '手作文创', '稻米驿站'],
            lat: null, lng: null,
            city: '延边朝鲜族自治州',
            keywords: ['云顶市集', '长白万巷步行街'],
            day: 2,
            order: 7,
            days: [2],
            openingHours: '20:10–21:30',
            duration: '',
            note: '安排在 18:30–20:00 酒店温泉（二刷）之后'
        },

        // ===== D3 =====
        {
            id: 'attr-reindeer',
            name: '雪绒花乐园 · 驯鹿园',
            brief: '近距离喂驯鹿，雪林拍照圣地',
            address: '二道白河镇 · 长白山雪绒花乐园',
            description: '皑皑白雪铺满林间，驯鹿性情温顺，可手持苔藓饲料亲手投喂、近距离合影。园内设有鄂温克特色撮罗子，木屋、雪原搭配灵动驯鹿，随手拍出北欧风大片；还能偶遇梅花鹿等萌宠。',
            highlights: ['手持苔藓喂驯鹿', '鄂温克撮罗子', '北欧风合影', '偶遇梅花鹿'],
            lat: null, lng: null,
            city: '延边朝鲜族自治州',
            keywords: ['长白山雪绒花乐园', '雪绒花驯鹿园'],
            day: 3,
            order: 1,
            days: [3],
            openingHours: '09:00–10:10',
            duration: '约1小时',
            note: ''
        },
        {
            id: 'attr-xueling',
            name: '雪岭景区',
            brief: '林海雪原木栈道，摩托爬犁自费',
            address: '安图县与和龙市交界 · 仙峰国家森林公园（老爷岭）',
            description: '素有「小雪乡」美誉，雪期漫长、粉雪厚实，积雪最深可达两米，拥有延边规模宏大的雾凇带；松树凝成圆滚滚的雪蘑菇，晴好之日可远眺长白山主峰。可漫步木栈道穿行雪原，或自费乘坐雪地摩托、马拉爬犁穿越林海。',
            highlights: ['木栈道穿行雪原', '雾凇带', '雪蘑菇', '远眺长白山主峰'],
            lat: null, lng: null,
            city: '延边朝鲜族自治州',
            keywords: ['长白山雪岭景区', '雪岭景区'],
            day: 3,
            order: 2,
            days: [3],
            openingHours: '11:20–14:20',
            duration: '',
            note: '含景区大门票；雪地摩托、马拉爬犁等园内娱乐项目自选自费（不含）；12:30–13:20 团餐午餐'
        },
        {
            id: 'attr-wall',
            name: '延边大学 · 网红弹幕墙',
            brief: '网红弹幕墙打卡，全天免费',
            address: '延吉市 · 延边大学周边',
            description: '满目的韩语标牌像弹幕一样带来冲击力，是很多人种草延吉的原因之一；可手持延吉限定咖啡，随手拍出韩风大片。',
            highlights: ['韩文招牌弹幕墙', '延吉限定咖啡', '韩风街拍'],
            lat: null, lng: null,
            city: '延边朝鲜族自治州',
            keywords: ['延边大学网红弹幕墙', '延吉网红弹幕墙', '延边大学'],
            day: 3,
            order: 3,
            days: [3, 4],
            openingHours: '',
            duration: '',
            note: 'D3 16:10–17:30 City Walk · 晚上可赏弹幕墙夜景；D4 10:50–11:50 收官打卡'
        },
        {
            id: 'attr-bath',
            name: '银浦洗浴',
            brief: '延吉式洗浴中心，自选自费',
            address: '延吉市白新街与长白山西路交叉口西 150 米',
            description: '延吉朝鲜式洗浴文化：一楼搓澡、二楼汗蒸，几十元即可洗浴汗蒸，提供一次性洗漱用品；消费达标可过夜，餐饮休闲一应俱全。',
            highlights: ['一楼搓澡', '二楼汗蒸', '一次性洗漱用品'],
            lat: null, lng: null,
            city: '延边朝鲜族自治州',
            keywords: ['银浦洗浴', '延吉银浦洗浴'],
            day: 3,
            order: 4,
            days: [3],
            openingHours: '20:50–22:20',
            duration: '',
            note: '自选自费项目'
        },

        // ===== D4 =====
        {
            id: 'attr-watermarket',
            name: '延吉水上市场',
            brief: '早市早餐街，打糕米肠云集',
            address: '延吉市 · 水上市场',
            description: '想了解一座城市，就去当地的早市溜达一圈。凌晨五六点已是人声鼎沸，地道泡菜、大酱、打糕、雪浓汤、沙参桔梗等各色朝鲜族风味美食琳琅满目；朝鲜语、东北方言、普通话交织回荡。',
            highlights: ['泡菜', '大酱', '打糕', '雪浓汤', '沙参桔梗'],
            lat: null, lng: null,
            city: '延边朝鲜族自治州',
            keywords: ['延吉水上市场'],
            day: 4,
            order: 1,
            days: [4],
            openingHours: '约 05:00–08:00',
            duration: '自选早市 05:00–07:00',
            note: '愿意早起的小伙伴可集中自行前往'
        },
        {
            id: 'attr-village',
            name: '延吉中国朝鲜民俗村',
            brief: '朝鲜族民俗村，朝鲜族服装写真',
            address: '延吉市 · 依山伴水的朝鲜族村寨',
            description: '一幢幢具有民族建筑风格的房屋整齐排列在小溪两旁。在古村落体验馆里可以荡秋千、压跷跷板、观看打糕制作等，体验纯正朝鲜族生活细节；还可以自费穿上朝鲜族服装拍写真。',
            highlights: ['荡秋千', '压跷跷板', '打糕制作', '朝鲜族服装写真（自费）'],
            lat: null, lng: null,
            city: '延边朝鲜族自治州',
            keywords: ['延吉中国朝鲜民俗村', '中国朝鲜族民俗园'],
            day: 4,
            order: 2,
            days: [4],
            openingHours: '09:10–10:40',
            duration: '约1.5小时',
            note: '朝鲜族服装写真为自选自费'
        },
        {
            id: 'attr-coffee',
            name: '劳顶笨咖啡（Rotty Bun）',
            brief: '网红咖啡歇脚，顺路买手信',
            address: '延吉市 · 延吉本土网红咖啡店',
            description: '延吉本土网红咖啡店。',
            highlights: ['延吉本土网红咖啡', '咖啡甜品'],
            lat: null, lng: null,
            city: '延边朝鲜族自治州',
            keywords: ['劳顶笨咖啡', 'Rotty Bun'],
            day: 4,
            order: 3,
            days: [4],
            openingHours: '13:10–14:00',
            duration: '约50分钟',
            note: '12:00–13:00 午餐自理（全州拌饭 / 恩评馆冷面 / 千里马参鸡汤）'
        },
        {
            id: 'attr-westmarket',
            name: '延吉西市场',
            brief: '手信批发市场，明太鱼米肠',
            address: '延吉市参花街 · 西市场',
            description: '自由活动、采买手信：西市场 / 新兴街特产，或回酒店大堂休息。',
            highlights: ['特产手信', '自由活动'],
            lat: null, lng: null,
            city: '延边朝鲜族自治州',
            keywords: ['延吉西市场', '延吉西市场参花街'],
            day: 4,
            order: 4,
            days: [4],
            openingHours: '14:00–16:20',
            duration: '约2小时',
            note: '16:40–17:00 集合装车'
        }
    ],

    // 酒店周边滑雪场（高德 PlaceSearch 周边 50km + Driving 驾车估算，2026-12-17 查询，按最近酒店筛选 50km/30分钟级）
    skiResorts: [
        {
            id: 'ski-1', name: '长白山冰雪欢乐谷滑雪场',
            brief: '镇郊戏雪滑雪场，距金水鹤15分钟',
            address: '二道白河镇安北村团结路 1 号',
            lat: 42.415068, lng: 128.218368,
            hotel: 'hotel-1', distance: 9248, duration: 903,
            tel: '',
            note: '二道白河镇安北村 · 滑雪 / 戏雪体验'
        },
        {
            id: 'ski-2', name: '长白山和平滑雪场',
            brief: '北坡专业雪场，6条初中高级道',
            address: '二道白河镇 · 长白山北景区环山公路东侧',
            lat: 42.289484, lng: 128.197628,
            hotel: 'hotel-1', distance: 23165, duration: 1707,
            tel: '',
            note: '长白山北坡专业滑雪场 · 6 条初中高级雪道 · 距北景区山门约 6 公里'
        },
        {
            id: 'ski-3', name: '长白山红松王滑雪场',
            brief: '森林公园内雪场，5条初中级道',
            address: '二道白河镇南 20 公里处 · 长白山国家森林公园内',
            lat: 42.214327, lng: 128.197120,
            hotel: 'hotel-1', distance: 28261, duration: 1834,
            tel: '',
            note: '长白山北坡 · 5 条初中级雪道 · 距北景区山门约 1.5 公里'
        },
        {
            id: 'ski-4', name: '天帝滑雪场',
            brief: '延吉市区雪场，离星程酒店最近',
            address: '延吉市公园街道公园路与延西街交叉口北 340 米',
            lat: 42.910744, lng: 129.496916,
            hotel: 'hotel-2', distance: 3695, duration: 980,
            tel: '',
            note: '延吉市区滑雪场 · 市区内便捷体验'
        },
        {
            id: 'ski-5', name: '国贸民俗村滑雪场',
            brief: '延吉南部小型雪场，适合亲子',
            address: '延吉市国贸高尔夫练习场旁',
            lat: 42.875510, lng: 129.464905,
            hotel: 'hotel-2', distance: 7205, duration: 1403,
            tel: '',
            note: '延吉市区南部 · 小型滑雪场'
        },
        {
            id: 'ski-6', name: '海兰江滑雪场',
            brief: '龙井马蹄山雪场，延大教学基地',
            address: '龙井市马蹄山 · 延边大学农学院西北',
            lat: 42.789791, lng: 129.391901,
            hotel: 'hotel-2', distance: 20128, duration: 1813,
            tel: '',
            note: '龙井马蹄山 · 4 条雪道 · 延边大学滑雪教学基地'
        }
    ],

    // 行程安排
    // routeIds：当天完整路线（含机场、酒店、市集、餐饮等，用于地图路线规划）
    // attractionIds：当天景点列表（用于行程概览与标记序号）
    itinerary: [
        {
            day: 1,
            date: '2026年12月11日',
            title: '第1天：上海 → 延吉 → 长白山二道白河',
            meals: { breakfast: '自理', lunch: '自理', dinner: '自理' },
            activities: [
                { time: '06:15–08:15', activity: '上海浦东 T1 集合值机 · DEMO01 飞往延吉（08:15 起飞）', location: '上海浦东国际机场 T1', poiId: 'airport-pvg' },
                { time: '11:00–12:00', activity: '落地延吉 · 接机集合，乘旅游大巴赴二道白河镇（车程约2小时）', location: '延吉朝阳川国际机场', poiId: 'airport-yinj' },
                { time: '14:50–15:20', activity: '入住长白山金水鹤温泉国际酒店', location: '金水鹤温泉国际酒店', poiId: 'hotel-1' },
                { time: '18:30–20:00', activity: '酒店长白山火山真温泉（室内温泉+游泳池 18:30–20:00）', location: '金水鹤温泉国际酒店', poiId: 'hotel-1' },
                { time: '20:10–21:10', activity: '夜游长白山恩都里（自由活动 60 分钟）', location: '长白山恩都里', poiId: 'attr-enduli' }
            ],
            routeIds: ['airport-pvg', 'airport-yinj', 'hotel-1', 'attr-enduli'],
            attractionIds: ['attr-enduli']
        },
        {
            day: 2,
            date: '2026年12月12日',
            title: '第2天：雾凇漂流 → 长白山北景区（天池）→ 云顶市集',
            meals: { breakfast: '酒店', lunch: '自理', dinner: '自理' },
            activities: [
                { time: '07:00–07:15', activity: '酒店出发，车赴雾凇漂流点（车程约10分钟）', location: '金水鹤温泉国际酒店', poiId: 'hotel-1' },
                { time: '07:15–08:15', activity: '长白山雾凇漂流（约40分钟，晨雾 + 两岸雾凇）', location: '长白山雾凇漂流', poiId: 'attr-drift' },
                { time: '08:35–09:00', activity: '酒店早餐（供应 07:00–09:00）', location: '金水鹤温泉国际酒店', poiId: 'hotel-1' },
                { time: '09:25–10:20', activity: '大巴赴长白山北景区山门，检票换乘环保车', location: '长白山北景区山门', poiId: 'attr-gate' },
                { time: '11:35–12:20', activity: '长白山天池 · 天文峰（含倒站车80元；恶劣天气关闭退到站车费）', location: '长白山天池', poiId: 'attr-tianchi' },
                { time: '13:40–14:40', activity: '长白瀑布 · 聚龙泉（步行往返约1小时）', location: '长白瀑布 · 聚龙泉', poiId: 'attr-waterfall' },
                { time: '15:00–15:30', activity: '绿渊潭', location: '绿渊潭', poiId: 'attr-green' },
                { time: '15:50–16:20', activity: '小天池（《雪山飞狐》拍摄基地）', location: '小天池', poiId: 'attr-pond' },
                { time: '16:20–17:25', activity: '环保车返回山门，大巴返回二道白河镇', location: '长白山北景区山门', poiId: 'attr-gate' },
                { time: '18:30–20:00', activity: '酒店温泉 · 二刷（室内温泉+游泳池 18:30–20:00）', location: '金水鹤温泉国际酒店', poiId: 'hotel-1' },
                { time: '20:10–21:30', activity: '云顶市集 · 长白万巷步行街（顺路打卡稻米驿站）', location: '云顶市集', poiId: 'attr-market' },
                { time: '21:50–22:00', activity: '返回酒店，22:30 入睡', location: '金水鹤温泉国际酒店', poiId: 'hotel-1' }
            ],
            routeIds: ['hotel-1', 'attr-drift', 'hotel-1', 'attr-gate', 'attr-tianchi', 'attr-waterfall', 'attr-green', 'attr-pond', 'attr-gate', 'attr-market', 'hotel-1'],
            attractionIds: ['attr-drift', 'attr-gate', 'attr-tianchi', 'attr-waterfall', 'attr-green', 'attr-pond', 'attr-market']
        },
        {
            day: 3,
            date: '2026年12月13日',
            title: '第3天：驯鹿园 → 雪岭林海雪原 → 延吉',
            meals: { breakfast: '酒店', lunch: '含（团餐）', dinner: '自理' },
            activities: [
                { time: '07:50–08:30', activity: '酒店早餐', location: '金水鹤温泉国际酒店', poiId: 'hotel-1' },
                { time: '08:30–08:45', activity: '退房 · 行李装车', location: '金水鹤温泉国际酒店', poiId: 'hotel-1' },
                { time: '09:00–10:10', activity: '雪绒花乐园 · 驯鹿园（手持苔藓喂驯鹿）', location: '雪绒花乐园 · 驯鹿园', poiId: 'attr-reindeer' },
                { time: '11:20–12:30', activity: '雪岭景区 · 木栈道穿行林海雪原', location: '雪岭景区', poiId: 'attr-xueling' },
                { time: '12:30–13:20', activity: '午餐（含 · 团餐）', location: '雪岭景区', poiId: 'attr-xueling' },
                { time: '13:20–14:20', activity: '雪岭深度游（雪地摩托 / 马拉爬犁，自选自费）', location: '雪岭景区', poiId: 'attr-xueling' },
                { time: '15:30–16:00', activity: '入住延吉星程酒店', location: '延吉星程酒店', poiId: 'hotel-2' },
                { time: '16:10–17:30', activity: '延边大学 City Walk · 网红弹幕墙', location: '延边大学 · 网红弹幕墙', poiId: 'attr-wall' },
                { time: '17:40–19:10', activity: '晚餐（自理）· 延吉烤肉：大叹号啤酒屋 / 釜元烤肉串吧 / 百年石锅饭', location: '延吉市', poiId: '' },
                { time: '20:50–22:20', activity: '朝鲜式洗浴（自选自费）· 银浦洗浴搓澡 + 汗蒸', location: '银浦洗浴', poiId: 'attr-bath' }
            ],
            routeIds: ['hotel-1', 'attr-reindeer', 'attr-xueling', 'hotel-2', 'attr-wall', 'attr-bath'],
            attractionIds: ['attr-reindeer', 'attr-xueling', 'attr-wall', 'attr-bath']
        },
        {
            day: 4,
            date: '2026年12月14日',
            title: '第4天：延吉 → 上海浦东 T1',
            meals: { breakfast: '酒店', lunch: '自理', dinner: '自理' },
            activities: [
                { time: '05:00–07:00', activity: '延吉水上市场早市（自选，营业约 05:00–08:00）', location: '延吉水上市场', poiId: 'attr-watermarket' },
                { time: '07:30–09:00', activity: '酒店早餐 · 整理行李 · 退房（早餐 07:00–10:00）', location: '延吉星程酒店', poiId: 'hotel-2' },
                { time: '09:10–10:40', activity: '延吉中国朝鲜民俗村（民俗体验，服装写真自费）', location: '延吉中国朝鲜民俗村', poiId: 'attr-village' },
                { time: '10:50–11:50', activity: '弹幕墙地标 · 收官打卡', location: '延边大学 · 网红弹幕墙', poiId: 'attr-wall' },
                { time: '12:00–13:00', activity: '午餐（自理）：全州拌饭 / 恩评馆冷面 / 千里马参鸡汤', location: '延吉市', poiId: '' },
                { time: '13:10–14:00', activity: '劳顶笨咖啡（Rotty Bun）', location: '劳顶笨咖啡', poiId: 'attr-coffee' },
                { time: '14:00–16:20', activity: '自由活动 · 采买手信（西市场 / 新兴街特产）', location: '延吉西市场', poiId: 'attr-westmarket' },
                { time: '16:40–19:50', activity: '集合装车，大巴赴延吉机场；值机托运 · 安检 · 登机，DEMO02 19:50 起飞', location: '延吉朝阳川国际机场', poiId: 'airport-yinj' },
                { time: '23:00–24:45', activity: '落地上海浦东 T1，取行李后打车回家（约1小时）', location: '上海浦东国际机场 T1', poiId: 'airport-pvg' }
            ],
            routeIds: ['hotel-2', 'attr-watermarket', 'hotel-2', 'attr-village', 'attr-wall', 'attr-coffee', 'attr-westmarket', 'airport-yinj', 'airport-pvg'],
            attractionIds: ['attr-watermarket', 'attr-village', 'attr-wall', 'attr-coffee', 'attr-westmarket']
        }
    ],

    // 重要提示（以出团通知为准）
    tips: [
        { category: 'important', icon: '🛂', text: '集合：12月11日 06:15 上海浦东机场 T1 航站楼 出发层，值机柜台 待定，携带有效身份证，自行值机托运' },
        { category: 'important', icon: '✈️', text: '航班：去程 DEMO01（12.11 浦东T1 08:15 → 延吉 11:00）；回程 DEMO02（12.14 延吉 19:50 → 浦东T1 23:00）' },
        { category: 'important', icon: '♨️', text: '温泉：金水鹤酒店室内温泉+泳池开放 18:30–20:00，占床赠送一次，请自备泳装，不泡不退' },
        { category: 'important', icon: '🏔️', text: '天池：能否看到取决于当日天气，恶劣天气景区会关闭天池，届时退还到站车 80 元' },
        { category: 'important', icon: '💸', text: '自费：雪岭雪地摩托/马拉爬犁、朝鲜族服装写真、延吉洗浴均为自选自费项目' },
        { category: 'normal', icon: '🕐', text: '早餐：金水鹤酒店 07:00–09:00（健身房 14:30–19:30）；延吉星程酒店 07:00–10:00（健身房 09:00–21:00，洗衣房 24H 免费）' },
        { category: 'normal', icon: '🌡️', text: '天气参考：D1 -15~-6℃ · D2 -20~-13℃ · D3 -14~-10℃ · D4 -16~-5℃，均晴天；每人赠送 10 片暖宝宝' },
        { category: 'normal', icon: '🧳', text: '行李：每程免费托运 20KG；充电宝 ≤2万毫安/100Wh、最多 2 块、须有 3C 标识、不可托运' },
        { category: 'normal', icon: '🧴', text: '液体：香水、喷雾、护肤品单瓶容器 >100ml 不可随身带上飞机，建议用小样装' },
        { category: 'normal', icon: '🧤', text: '装备：羽绒厚长外套 + 保暖打底衣 + 防滑旅游雪地鞋 + 保温杯 + 雨具 + 太阳镜' },
        { category: 'normal', icon: '📞', text: '导游：示例向导；接机牌「冬日旅行团」' },
        { category: 'normal', icon: '⚠️', text: '安全：长白山多为沙石路、坡度较大，走路不拍照、拍照不走路；下山走「Z」字形；禁止在山区吸烟点火' }
    ],

    // 紧急联系方式
    emergencyContacts: [
        { name: '示例向导', phone: '' },
        { name: '紧急报警', phone: '110' },
        { name: '急救', phone: '120' },
        { name: '旅游服务热线', phone: '12301' }
    ]
};
