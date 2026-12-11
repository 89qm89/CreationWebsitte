export const OUTFIT_PRICE = 60;

export const TOWN = {
  title: '第十三声钟',
  summary: '奇物镇的钟每天只敲十二下。偏偏有一天，黄昏多了一声，八封没写地址的信跟着掉了出来。',
  introduction: '在海雾散开以前，你会在钟楼邮局门口看到一台蓝绿色的扭蛋机。它原本是镇上的失物箱，直到那一晚，八个居民分别往箱里放了一样东西。第二天，转动它的人就遇见了第一个新朋友。',
};

export const DISTRICTS = [
  {
    id: 'clock',
    name: '钟楼街',
    image: 'clock.webp',
    detail: '过了广场喷泉，沿拱廊一直走就是邮局。邮差会在最后一声钟响后出门，乐队却在那里多等一拍。',
    places: ['钟楼石阶', '广场喷泉', '回廊庭院'],
    residents: ['potato', 'pudding'],
  },
  {
    id: 'tide',
    name: '雾潮港',
    image: 'tide.webp',
    detail: '顺着站台的铁轨能找到末班电车。沿栈桥拐个弯，灯塔就立在海面上。',
    places: ['末班电车', '海上栈桥', '栈桥灯塔'],
    residents: ['jelly', 'octopus'],
  },
  {
    id: 'lantern',
    name: '灯盏巷',
    image: 'lantern.webp',
    detail: '顺着一串串灯笼走，先闻见热汤，再闻见咖啡。走到石门下回头，可以看见整条巷子的灯。',
    places: ['热汤摊', '咖啡小窗', '灯盏门'],
    residents: ['rice', 'ghost'],
  },
  {
    id: 'garden',
    name: '浮云温室',
    image: 'garden.webp',
    detail: '光穿过玻璃穹顶，落在藤蔓、花畦和水庭里。园丁总把长椅擦得干干净净，留给来躲雨的人。',
    places: ['温室花畦', '穹顶水庭', '外庭花园'],
    residents: ['cloud', 'cactus'],
  },
];

// Each chapter follows the same extra chime from a different resident's point of view.
export const CHRONICLE = {
  potato: {
    title: '黄昏邮差',
    district: 'clock',
    line: '路没走错。我是在等风把信翻到正面。',
    chapters: [
      {
        title: '一封写给明天的信',
        text: '发呆土豆负责送那些写错地址的信。他在钟楼台阶上一坐就是半天，直到看清信封上的字。镇民都以为他在偷懒，只有摸鱼水母知道，他坐得够久，就能听见纸里的声音。',
      },
      {
        title: '今天先别走',
        text: '第十三声响起那晚，信封里传来了布丁星人的排练声，最后一句却是随缘仙人掌的声音：“明天要是下雨，有空就来坐坐。”土豆没有找落款。第二天他把八封信都带到了温室，还记得给自己带一把椅子。',
      },
    ],
    bonds: [{ id: 'jelly', text: '她每天把末班车晚开一分钟，等土豆送到最后一封信。' }],
    outfits: [
      { id: 'post', name: '黄昏邮局', description: '邮包的夹层缝得特别深，可以藏一封舍不得寄出去的信。', image: 'potato-post.webp' },
      { id: 'stars', name: '星野观测员', description: '厚毯子和小望远镜来自钟楼顶。他借了很多年，管理员后来把借条改成了赠条。', image: 'potato-stars.webp' },
    ],
  },
  jelly: {
    title: '末班电车车长',
    district: 'tide',
    line: '末班车？再等一会儿，可能还有人在赶路。',
    chapters: [
      {
        title: '时刻表背后的小字',
        text: '摸鱼水母开着雾潮港唯一一辆蓝色电车。发车时刻写得很准，唯一的例外印在背面：“如果有人在跑，等他。”她喜欢看乘客追上来以后，忽然愿意慢下来走最后几步。',
      },
      {
        title: '多出来的一站',
        text: '钟响了十三下以后，车票上多出了一个站名，叫“你想回去的地方”。她拉下铃绳，让每位乘客都报了一次站。轮到自己时，她想了想，报了灯盏巷那间一直给车长留着窗边座位的咖啡馆。',
      },
    ],
    bonds: [{ id: 'potato', text: '她的车票背面有一行特别小的字，只有这位邮差认真读过。' }],
    outfits: [
      { id: 'tram', name: '雾潮车长', description: '帽沿用了防潮的蜡线，口袋里常有一张没打孔的车票。', image: 'jelly-tram.webp' },
      { id: 'dive', name: '泡泡潜航员', description: '港口大扫除那天，她戴上潜水镜，把卡在轨道里的星星捞了出来。', image: 'jelly-dive.webp' },
    ],
  },
  rice: {
    title: '灯盏巷热汤摊主',
    district: 'lantern',
    line: '说了多少次，空着肚子生气容易误会别人。',
    chapters: [
      {
        title: '一碗可以赊账的汤',
        text: '暴躁饭团的小摊有三个规定：别敲锅，别催汤，空着肚子的人不用付钱。最后一条没有写在牌子上。有一回社恐小云在摊前站了很久，他端出两碗汤，说第二碗是煮多了。',
      },
      {
        title: '锅盖怎么会唱歌',
        text: '第十三声落进锅里，锅盖突然跟着布丁乐队的节拍跳起来。饭团压住它时，发现灶下夹着一封信。信上没有署名，只写着“你每次都说煮多了”。他把那张纸折好，藏进了围裙最干净的口袋。',
      },
    ],
    bonds: [{ id: 'cloud', text: '她后来画了一张小牌子，“今天的汤不烫”，拜托饭团摆在柜台上。' }],
    outfits: [
      { id: 'soup', name: '晚灯汤摊', description: '耐脏的旧围裙有两个口袋。左边装零钱，右边装免费的那碗。', image: 'rice-soup.webp' },
      { id: 'pepper', name: '红椒主厨', description: '节庆时才穿的红披肩。辣椒扣子是小云用一小截彩虹换来的。', image: 'rice-pepper.webp' },
    ],
  },
  cloud: {
    title: '温室天气学徒',
    district: 'garden',
    line: '我有很漂亮的彩虹。等人少一点再给你看。',
    chapters: [
      {
        title: '漏雨的天气预报',
        text: '社恐小云刚到温室时，交出的第一张天气预报被自己淋湿了。仙人掌把花盆往纸下挪了挪，说今天本来就该浇水。从那天起，她每天都会在预报的角落画一朵想见的花。',
      },
      {
        title: '只给一条街的虹',
        text: '钟楼多敲了一下，街上的雨突然停在半空。小云把水滴一颗颗串起来，做成一条刚好能遮住热汤摊的虹。她在虹的下面放了一封没署名的信，然后绕路去喝汤，假装自己只是路过。',
      },
    ],
    bonds: [{ id: 'cactus', text: '他把温室最靠窗的位置给了小云。她的雨从来不用提前打招呼。' }],
    outfits: [
      { id: 'rain', name: '第一场小雨', description: '黄色雨帽很宽。害羞的时候把帽沿往下拉，就只能看到自己的两只脚。', image: 'cloud-rain.webp' },
      { id: 'ribbon', name: '虹线收集员', description: '披肩上的细虹能拆下来补衣服。小云最喜欢补上那些其实不大的裂口。', image: 'cloud-ribbon.webp' },
    ],
  },
  ghost: {
    title: '凌晨咖啡馆主理人',
    district: 'lantern',
    line: '困了可以先趴着。我负责替你把灯留着。',
    chapters: [
      {
        title: '两点零一分的咖啡',
        text: '咖啡幽灵本来住在一张老收据里，被店主擦柜台时一起捡了起来。店主退休以后，他每天凌晨两点零一分开灯，给等早班车的人留一摞干净的杯子。夜深的时候，他会把旧收据摊平，读一遍背后的配方。',
      },
      {
        title: '给一杯空杯写名字',
        text: '那晚钟声多了一下，照常空着的窗边杯子冒出了热气。他在杯底看到一行新字：“要喝自己的那杯。”幽灵给自己做了一杯没有咖啡因的拿铁，把围裙挂到椅背上，第一次在客人来以前睡着了。',
      },
    ],
    bonds: [{ id: 'rice', text: '收摊后饭团常送来半碗热汤。幽灵会帮他把碗洗好，第二天放回摊前。' }],
    outfits: [
      { id: 'brew', name: '凌晨开店', description: '这件咖啡围裙继承了两代店主。右侧的小口袋刚好能放下那张旧收据。', image: 'ghost-brew.webp' },
      { id: 'lantern', name: '长夜守灯人', description: '天气太冷的夜晚，他披上藏蓝斗篷，把门灯一路提到港口。', image: 'ghost-lantern.webp' },
    ],
  },
  pudding: {
    title: '钟楼广场乐手',
    district: 'clock',
    line: '刚才半拍晃出去啦。我去把它接回来。',
    chapters: [
      {
        title: '乐谱上刚好空了一拍',
        text: '布丁星人到镇上的第一天，广场乐队请他坐稳一点。他照做了，整首曲子也跟着僵住了。后来灵感章鱼把他的碟子换成一只薄铜盘，请他想怎么晃就怎么晃。乐队终于找到了少的那拍。',
      },
      {
        title: '指挥一声没响过的钟',
        text: '那晚到了最后一拍，布丁却还举着指挥棒。他听见一声很轻的钟，像有人在远处敲玻璃。乐手们跟着等了半拍，台下原本准备离开的镇民也停下来。就在那一会儿，第一封信落到了他的铜盘上。',
      },
    ],
    bonds: [{ id: 'octopus', text: '章鱼每次带来新乐器，布丁总是第一个愿意试。迄今只有一件炸过。' }],
    outfits: [
      { id: 'brass', name: '黄桃铜管手', description: '红马甲是乐队筹钱买的。为了给樱桃留位置，原配礼帽改成了领结。', image: 'pudding-brass.webp' },
      { id: 'comet', name: '彗星指挥家', description: '燕尾服的两条尾巴摇起来像彗星。停不住的时候，刚好能帮大家打拍子。', image: 'pudding-comet.webp' },
    ],
  },
  cactus: {
    title: '浮云温室园丁',
    district: 'garden',
    line: '不开花也行。那今天就在这里晒太阳。',
    chapters: [
      {
        title: '给烂花盆留个位置',
        text: '随缘仙人掌走过三片沙漠，才在浮云温室找到适合自己的裂花盆。镇民想给他换新的，他把手伸进那条缝里，说有风进来正舒服。后来温室空出的一排架子上，摆满了大家舍不得扔的裂花盆。',
      },
      {
        title: '朝窗外开的花',
        text: '收到那晚的信以前，他从没发现温室里的花一过黄昏，就会齐刷刷转向钟楼。第二天他把盆一个个转回窗外，留了一把椅子和八杯温水。小云问要不要浇花，他说先等大家坐下再说。',
      },
    ],
    bonds: [{ id: 'cloud', text: '她负责看天气，他负责照顾花。下错的雨，就算温室加了一次餐。' }],
    outfits: [
      { id: 'garden', name: '晴天值班', description: '遮阳草帽留了一个小洞，让头顶的花刚好伸出来晒太阳。', image: 'cactus-garden.webp' },
      { id: 'dune', name: '落日旅人', description: '橙色披风还带着一粒远方的沙。罗盘坏了以后，他发现只要跟着太阳走就够了。', image: 'cactus-dune.webp' },
    ],
  },
  octopus: {
    title: '旧码头制图师',
    district: 'tide',
    line: '地图上画的那条路，等我们走过去就有了。',
    chapters: [
      {
        title: '第八只手在画什么',
        text: '灵感章鱼七只手用来修表、画图和找丢了的铅笔，第八只手从不参加排班。它专门画地图上没有的东西，比如晚归的人可以走的小近路，或者刚好能停两个人的小台阶。',
      },
      {
        title: '钟楼里藏着一枚零钱',
        text: '他顺着第十三下的回音拆开钟盖，摸到一枚卡住的扭蛋机代币。代币背面刻着八扇小窗，跟镇上的八个座位一一对得上。他没把钟调回去，只记了条维修备注：“偶尔会多响一声。功能正常。”',
      },
    ],
    bonds: [{ id: 'pudding', text: '只有布丁知道，第八只手画图时有个很轻的节奏。' }],
    outfits: [
      { id: 'fixer', name: '第八只手工坊', description: '铜眼镜外加一条工具腰带。每小时会从腰带里掉出一颗多余的螺丝。', image: 'octopus-fixer.webp' },
      { id: 'atlas', name: '星图抄写员', description: '披风上的金线是镇子的夜路图。找到第八扇窗时，最后一笔才会亮起来。', image: 'octopus-atlas.webp' },
    ],
  },
};

export const OUTFITS = Object.fromEntries(Object.entries(CHRONICLE).map(([id, { outfits }]) => [id, outfits]));
