const chapters = [
  {title:'书坊对弈', product:'纸灯', quota:3, loose:['小铜铃','蒲扇','毛笔','荷花灯'], steps:[['纸灯',['灯架','宣纸']]]},
  {title:'庭院戏童', product:'童玩套装', quota:4, loose:['拨浪鼓','不倒翁','面具','提线木偶','木梳','团扇'], steps:[['泥人',['胶泥','朱砂颜料']],['提线木偶',['木偶','提线']],['童玩套装',['泥人','面具','提线木偶']]]},
  {title:'织造手作', product:'行路雨具', quota:3, loose:['香囊','帽子','围巾','布兜'], steps:[['雨伞',['伞骨','油纸']],['斗笠',['竹篾','麻绳']],['行路雨具',['雨伞','斗笠']]]},
  {title:'竹作工坊', product:'竹扇', quota:3, loose:['竹蜻蜓','木刀','木剑'], steps:[], workshop:'fan'},
  {title:'青白瓷坊', product:'一泥成器', quota:2, loose:['青瓷小碟','竹编杯套'], steps:[], workshop:'pottery', localDelivery:true},
  {title:'春宴雅集', product:'春宴花糕', quota:2, loose:['桃花手帕','燕子风筝'], steps:[], workshop:'cake', localDelivery:true},
  {title:'茶铺吃瓜', product:'黄酒', quota:25, loose:['茶叶','茶叶罐','食盒','算盘'], steps:[['黄酒',['糯米','酒曲']]]}
];
const finalChapter=chapters.length-1;
const chapterEntrances=['bookshop','courtyard','embroidery','bamboo','porcelain','springBanquet','tea'];
// Coordinates mark where the bottom of each item meets its support.
const placements = {
 灯架:[0,'street',.245,.805,'大树右侧的石板路上'],宣纸:[0,'bookshop',.842,.881,'书桌右侧的木地板上'],
 小铜铃:[0,'street',.194,.84,'树旁的石板上'],蒲扇:[0,'street',.237,.87,'街边石板路上'],
 毛笔:[0,'bookshop',.606,.567,'右侧书桌上，笔筒左边'],荷花灯:[0,'bookshop',.246,.273,'棋桌后方的屏风右侧'],
 胶泥:[1,'courtyard',.49,.765,'芭蕉树下的石板上'],朱砂颜料:[1,'courtyard',.659,.704,'桌面右角'],
 面具:[1,'courtyard',.085,.728,'左侧回廊台阶旁'],木偶:[1,'courtyard',.873,.777,'右侧回廊台阶旁'],提线:[1,'courtyard',.532,.866,'芭蕉树前的石板上'],
 拨浪鼓:[1,'street',.282,.82,'沿街石板路上'],不倒翁:[1,'street',.314,.795,'花坛左侧的石板上'],
 木梳:[1,'courtyard',.58,.676,'桌面左角'],团扇:[1,'courtyard',.224,.907,'庭院前排石板上'],
 伞骨:[2,'street',.212,.895,'树旁石板路靠前处'],油纸:[2,'bookshop',.602,.857,'右侧长案前的木地板上'],
 竹篾:[2,'courtyard',.785,.853,'右侧回廊前的石板上'],麻绳:[2,'embroidery',.615,.898,'织布架右侧地面'],
 香囊:[2,'embroidery',.307,.745,'织架左侧花丛旁的空地上'],帽子:[2,'embroidery',.478,.931,'中央织机前的石板上'],
 围巾:[2,'embroidery',.748,.679,'右侧织坊的木台上'],布兜:[2,'embroidery',.872,.879,'右侧台阶前的石板上'],
 糯米:[6,'tea',.723,.69,'柜台前的地面上'],酒曲:[6,'tea',.934,.697,'茶铺右侧门外的长凳上'],
 茶叶:[6,'tea',.156,.831,'煮茶用的矮桌上'],茶叶罐:[6,'tea',.369,.818,'露天茶桌上'],
 食盒:[6,'tea',.862,.858,'门边台阶下'],算盘:[6,'tea',.665,.682,'茶铺门槛内侧的地面上'],
 青瓷小碟:[4,'porcelain',.398,.678,'柜台上，碟沿有三点褐斑'],
 竹编杯套:[4,'porcelain',.466,.914,'柜脚的瓷杯下露出半圈竹纹，先抬起杯子'],
 桃花手帕:[5,'springBanquet',.743,.582,'宴桌边露出一角桃花绣纹'],
 燕子风筝:[5,'springBanquet',.712,.238,'问问席上举袖遮面的客人'],
 竹蜻蜓:[3,'bamboo',.215,.877,'前方晒竹匾上'],木刀:[3,'bamboo',.363,.776,'成捆竹料旁的地面'],木剑:[3,'bamboo',.559,.921,'编篮房门前的石板上']
};
