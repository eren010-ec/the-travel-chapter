// Which countries a trip visits, worked out from its title (trips.region is not used).
// Returns ISO 3166-1 alpha-2 codes (one passport stamp per code on the member dashboard).
// Add a keyword here when a new trip's title doesn't name its country.
(function () {
  const RULES = [
    // Multi-country tours — routes taken from the trip descriptions.
    [['CENTRAL EUROPE'], ['DE', 'NL', 'BE', 'FR', 'LU']],
    [['EASTERN EUROPE'], ['CZ', 'SK', 'HU', 'AT', 'DE', 'LI', 'CH']],
    [['BALKANS'], ['SI', 'HR', 'BA', 'ME', 'MK', 'AL']],
    [['CAUCASUS'], ['AZ', 'GE', 'AM']],
    [['SCANDINAVIA'], ['DK', 'NO']],
    [['AURORA', 'LAPLAND'], ['NO', 'FI']],

    // China (Chinese + English place names). "KUCHING–X CHARTER" titles only depart
    // from Kuching, so Kuching alone never counts as Malaysia.
    [['中国', 'CHINA', '云南', 'YUNNAN', '西安', "XI'AN", 'XIAN', 'X‘IAN', '华山', '桂林', 'GUILIN',
      '张家界', 'ZHANGJIAJIE', '贵阳', 'GUIYANG', '贵州', 'GUIZHOU', '武汉', 'WUHAN', '恩施', 'ENSHI',
      '新疆', 'XINJIANG', '北京', 'BEIJING', '九寨沟', 'JIUZHAIGOU', '山东', 'SHANDONG', '泰山',
      '河南', 'HENAN', '重庆', 'CHONGQING', '成都', 'CHENGDU', '深圳', 'SHENZHEN', '上海', 'SHANGHAI',
      '敦煌', 'DUNHUANG', '海南', 'HAINAN', '郴州', 'CHENZHOU', '广州', 'GUANGZHOU', '丝绸之路', 'SILK ROAD',
      '青海', 'QINGHAI', '内蒙古', 'INNER MONGOLIA', '哈尔滨', 'HARBIN', '江西', 'JIANGXI', '昆明', 'KUNMING',
      '香格里拉', 'SHANGRI-LA', '杭州', 'HANGZHOU', '广西', 'GUANGXI', '西藏', 'TIBET'], ['CN']],
    [['不丹', 'BHUTAN'], ['BT']],
    [['香港', 'HONG KONG'], ['HK']],
    [['澳门', 'MACAU', 'MACAO'], ['MO']],
    [['台湾', 'TAIWAN', 'ALISHAN', 'TAIPEI'], ['TW']],

    [['JAPAN', '日本', 'KANSAI', 'TOHOKU', 'HOKKAIDO', 'TOKYO', 'OSAKA', 'KYOTO', 'TATEYAMA', 'FUJI', 'OKINAWA', 'KYUSHU'], ['JP']],
    [['KOREA', '韩国', 'SEOUL', 'JEJU', 'BUSAN'], ['KR']],
    [['VIETNAM', 'DANANG', 'DA NANG', 'HANOI', 'SAPA', 'NHA TRANG', 'PHU QUOC', 'HO CHI MINH', 'HALONG'], ['VN']],
    [['THAILAND', 'CHIANGMAI', 'CHIANG MAI', 'KRABI', 'BANGKOK', 'KANCHANABURI', 'HATYAI', 'HAT YAI', 'PHUKET', 'PATTAYA'], ['TH']],
    [['INDONESIA', 'BATAM', 'BALI', 'BINTAN', 'LOMBOK', 'JAKARTA', 'BANDUNG', 'YOGYAKARTA'], ['ID']],
    [['MALAYSIA', 'TIOMAN', 'SEMPORNA', 'GENTING', 'KUCHING CITY', 'ANNAH RAIS', 'LONG HOUSE', 'LONGHOUSE',
      'LEISURE DIVE', 'SNORKELLING', 'LANGKAWI', 'PENANG', 'SABAH', 'KOTA KINABALU', 'CAMERON', 'MALACCA', 'MELAKA'], ['MY']],
    [['SINGAPORE'], ['SG']],
    [['MALDIVES'], ['MV']],
    [['SRI LANKA'], ['LK']],
    [['UZBEKISTAN'], ['UZ']],
    [['TURKEY', 'TÜRKIYE', 'TURKIYE', 'ISTANBUL'], ['TR']],
    [['DUBAI', 'ABU DHABI', 'UAE'], ['AE']],
    [['EGYPT'], ['EG']],
    [['MOROCCO'], ['MA']],
    [['TUNISIA'], ['TN']],

    [['ENGLAND', 'LONDON', 'SCOTLAND', 'UNITED KINGDOM'], ['GB']],
    [['FRANCE', 'PARIS'], ['FR']],
    [['SWITZERLAND', 'SWISS'], ['CH']],
    [['ITALY', 'ROME', 'VENICE'], ['IT']],
    [['SPAIN'], ['ES']],
    [['PORTUGAL'], ['PT']],
    [['GREECE'], ['GR']],
    [['GERMANY'], ['DE']],
    [['DENMARK'], ['DK']],
    [['NORWAY'], ['NO']],
    [['SWEDEN'], ['SE']],
    [['FINLAND'], ['FI']],
    [['ICELAND'], ['IS']],
    [['RUSSIA'], ['RU']],

    [['USA', 'GRAND CANYON', 'AMERICA', 'HAWAII'], ['US']],
    [['CANADA'], ['CA']],
    [['AUSTRALIA', 'SYDNEY', 'MELBOURNE', 'PERTH'], ['AU']],
    [['NEW ZEALAND'], ['NZ']],
  ];

  function tripCountries(title) {
    const t = String(title || '').toUpperCase();
    const out = new Set();
    for (const [words, codes] of RULES) {
      if (words.some(w => t.includes(w))) codes.forEach(c => out.add(c));
    }
    // A plain "EUROPE" tour (also EUROPE+LONDON+DUBAI) is the classic Western Europe loop.
    if (/\bEUROPE\b/.test(t) && !/(CENTRAL|EASTERN) EUROPE/.test(t)) ['FR', 'BE', 'NL', 'DE', 'CH'].forEach(c => out.add(c));
    return [...out];
  }

  window.TC_tripCountries = tripCountries;

  // ── Cities, for the passport stamps ──
  // Per country: "English|中文|EXTRA ALIAS|…" separated by ";". Matched against the trip title and
  // its itinerary day titles (English, case-insensitive, or the Chinese name). Kuala Lumpur is left
  // out on purpose — it's where trips depart from. Add a city here when a new itinerary isn't picked up.
  const CITY_DATA = {
    JP: 'Osaka|大阪;Kyoto|京都;Kobe|神户;Nara|奈良;Tokyo|东京;Gifu|岐阜;Takayama|高山;Shirakawa-go|白川乡|SHIRAKAWAGO|合掌村;Azumino|安昙野;Kawaguchiko|河口湖|FUJIKAWAGUCHIKO;Mt Fuji|富士山|MT. FUJI|MT FUJI|MOUNT FUJI;Hakone|箱根;Atami|热海;Izu|伊豆;Kamakura|镰仓;Kawagoe|川越;Nikko|日光;Kinugawa|鬼怒川;Kanazawa|金泽;Tateyama|立山;Sendai|仙台;Yamagata|山形;Ginzan Onsen|银山温泉;Zao|藏王|MT. ZAO;Aizu-Wakamatsu|会津若松|AIZUWAKAMATSU|AIZU;Kitakata|喜多方;Sapporo|札幌;Otaru|小樽;Hakodate|函馆;Noboribetsu|登别;Lake Toya|洞爷湖;Asahikawa|旭川;Biei|美瑛;Furano|富良野;Sounkyo|层云峡;Fukuoka|福冈;Hiroshima|广岛;Okinawa|冲绳',
    CN: "Beijing|北京;Shanghai|上海;Guilin|桂林;Yangshuo|阳朔;Longsheng|龙胜;Lipu|荔浦;Xi'an|西安|XI’AN|XIAN;Huashan|华山;Lintong|临潼;Kunming|昆明;Dali|大理;Lijiang|丽江;Shangri-La|香格里拉;Mile|弥勒;Puzhehei|普者黑;Guangnan|广南;Guiyang|贵阳;Anshun|安顺;Kaili|凯里;Xijiang|西江;Libo|荔波;Danzhai|丹寨;Xingyi|兴义;Fanjingshan|梵净山|MT. FANJING;Chongqing|重庆;Dazu|大足;Wulong|武隆;Pengshui|彭水;Chengdu|成都;Leshan|乐山;Emeishan|峨眉山|MT. EMEI;Dujiangyan|都江堰;Jiuzhaigou|九寨沟;Huanglong|黄龙;Songpan|松潘;Wuhan|武汉;Enshi|恩施;Xuan'en|宣恩|XUAN’EN;Yichang|宜昌;Changsha|长沙;Zhangjiajie|张家界;Fenghuang|凤凰古城|FENGHUANG;Changde|常德;Furong Town|芙蓉镇;Chenzhou|郴州;Urumqi|乌鲁木齐;Turpan|吐鲁番;Kanas|喀纳斯;Hemu|禾木;Burqin|布尔津;Koktokay|可可托海;Yining|伊宁;Sayram Lake|赛里木湖|SAILIMU;Nalati|那拉提;Altay|阿勒泰;Tianchi|天池;Dunhuang|敦煌;Jiayuguan|嘉峪关;Zhangye|张掖;Jiuquan|酒泉;Harbin|哈尔滨;Changchun|长春;Jilin|吉林;Yanji|延吉;Snow Town|雪乡;Hohhot|呼和浩特;Ordos|鄂尔多斯;Jinan|济南;Qingdao|青岛;Yantai|烟台;Penglai|蓬莱;Weihai|威海;Weifang|潍坊;Zibo|淄博;Qufu|曲阜;Tai'an|泰安|TAI’AN;Mount Tai|泰山|MT. TAI;Linyi|临沂;Zhengzhou|郑州;Kaifeng|开封;Luoyang|洛阳;Dengfeng|登封;Hangzhou|杭州;Suzhou|苏州;Wuxi|无锡;Wuzhen|乌镇;Shaoxing|绍兴;Jinhua|金华;Wuyuan|婺源;Jingdezhen|景德镇;Shangrao|上饶;Guangzhou|广州;Shenzhen|深圳;Shaoguan|韶关;Sanya|三亚;Boao|博鳌;Huangshan|黄山",
    TW: 'Taipei|台北;Jiufen|九份;Shifen|十分;Taichung|台中;Sun Moon Lake|日月潭;Alishan|阿里山;Chiayi|嘉义;Kaohsiung|高雄;Tainan|台南;Hualien|花莲;Taoyuan|桃园',
    HK: 'Hong Kong|香港', MO: 'Macau|澳门',
    KR: 'Seoul|首尔;Busan|釜山;Jeju|济州;Nami Island|南怡岛',
    TH: 'Bangkok|曼谷;Chiang Mai|清迈;Chiang Rai|清莱;Pai|拜县;Krabi|甲米;Phuket|普吉;Pattaya|芭提雅;Hat Yai|合艾|HATYAI;Kanchanaburi|北碧',
    VN: 'Hanoi|河内;Ha Long Bay|下龙湾|HALONG;Sapa|沙坝;Lao Cai|老街;Da Nang|岘港|DANANG;Hoi An|会安;Ba Na Hills|巴拿山;Nha Trang|芽庄;Da Lat|大叻|DALAT;Phu Quoc|富国岛;Ho Chi Minh City|胡志明|HO CHI MINH',
    LK: 'Colombo|科伦坡;Negombo|尼甘布;Kandy|康提;Sigiriya|狮子岩;Dambulla|丹布勒;Nuwara Eliya|努沃勒埃利耶;Ella|埃拉;Yala|雅拉;Galle|加勒;Bentota|本托塔',
    BT: 'Paro|帕罗;Thimphu|廷布;Punakha|普那卡',
    ID: 'Bali|巴厘岛;Jakarta|雅加达;Bandung|万隆;Batam|巴淡岛',
    MY: 'Kuching|古晋;Tioman|刁曼岛;Genting Highlands|云顶|GENTING;Semporna|仙本那;Kota Kinabalu|亚庇;Penang|槟城;Langkawi|兰卡威;Malacca|马六甲|MELAKA;Annah Rais|安纳莱斯', KH: 'Siem Reap|暹粒;Phnom Penh|金边',
    NZ: 'Auckland|奥克兰;Rotorua|罗托鲁瓦;Hobbiton|霍比特村;Waitomo|怀托摩;Christchurch|基督城;Queenstown|皇后镇;Arrowtown|箭镇;Lake Tekapo|特卡波湖;Lake Pukaki|普卡基湖;Mount Cook|库克山|MT COOK|MT. COOK',
    AU: 'Sydney|悉尼;Melbourne|墨尔本;Perth|珀斯;Gold Coast|黄金海岸;Brisbane|布里斯班',
    US: 'Los Angeles|洛杉矶;Las Vegas|拉斯维加斯;San Francisco|旧金山;Grand Canyon|大峡谷;Yosemite|优胜美地;Anaheim|安纳海姆;New York|纽约;Hawaii|夏威夷',
    CA: 'Vancouver|温哥华;Toronto|多伦多;Banff|班夫',
    GB: 'London|伦敦;Edinburgh|爱丁堡;Oxford|牛津;Cambridge|剑桥',
    FR: 'Paris|巴黎;Reims|兰斯;Versailles|凡尔赛;Evian|依云;Yvoire|伊瓦尔;Strasbourg|斯特拉斯堡;Nice|尼斯',
    BE: 'Brussels|布鲁塞尔;Bruges|布鲁日', NL: 'Amsterdam|阿姆斯特丹;Giethoorn|羊角村;Zaanse Schans|桑斯安斯', LU: 'Luxembourg|卢森堡',
    DE: 'Frankfurt|法兰克福;Heidelberg|海德堡;Cologne|科隆;Bonn|波恩;Koblenz|科布伦茨;Trier|特里尔;Titisee|蒂蒂湖;Munich|慕尼黑;Stuttgart|斯图加特;Ingolstadt|英戈尔施塔特;Berlin|柏林;Füssen|富森|FUSSEN',
    CH: 'Zurich|苏黎世;Lucerne|琉森;Interlaken|因特拉肯;Bern|伯尔尼;Geneva|日内瓦;Lausanne|洛桑;Montreux|蒙特勒;Vevey|沃韦;Zermatt|采尔马特;Saas-Fee|萨斯费;Lugano|卢加诺;Engelberg|英格堡;Titlis|铁力士山;Schaffhausen|沙夫豪森;St. Gallen|圣加仑;Sion|锡永;Iseltwald|伊塞尔特瓦尔德',
    AT: 'Vienna|维也纳;Salzburg|萨尔茨堡;Hallstatt|哈尔施塔特;Innsbruck|因斯布鲁克', LI: 'Vaduz|瓦杜兹',
    CZ: 'Prague|布拉格;Český Krumlov|克鲁姆洛夫|KRUMLOV;Karlovy Vary|卡罗维发利;Brno|布尔诺', SK: 'Bratislava|布拉迪斯拉发', HU: 'Budapest|布达佩斯', PL: 'Krakow|克拉科夫;Warsaw|华沙',
    IT: 'Rome|罗马;Florence|佛罗伦萨;Venice|威尼斯;Milan|米兰;Pisa|比萨;Verona|维罗纳;Siena|锡耶纳;Cinque Terre|五渔村;Orvieto|奥维多;Perugia|佩鲁贾;Pienza|皮恩扎;Montepulciano|蒙特普尔恰诺;Arezzo|阿雷佐;Maranello|马拉内罗;Naples|那不勒斯',
    ES: 'Madrid|马德里;Barcelona|巴塞罗那;Seville|塞维利亚;Granada|格拉纳达;Toledo|托莱多;Segovia|塞哥维亚;Valencia|瓦伦西亚;Malaga|马拉加;Ronda|龙达;Mijas|米哈斯;Salamanca|萨拉曼卡;Zaragoza|萨拉戈萨;Tarragona|塔拉戈纳;Alicante|阿利坎特',
    PT: 'Lisbon|里斯本;Porto|波尔图;Coimbra|科英布拉;Sintra|辛特拉', GR: 'Athens|雅典;Santorini|圣托里尼;Mykonos|米克诺斯',
    SI: 'Ljubljana|卢布尔雅那;Bled|布莱德', HR: 'Zagreb|萨格勒布;Plitvice|十六湖;Split|斯普利特;Dubrovnik|杜布罗夫尼克;Zadar|扎达尔',
    BA: 'Mostar|莫斯塔尔;Sarajevo|萨拉热窝;Blagaj|布拉加伊', ME: 'Kotor|科托尔;Budva|布德瓦;Perast|佩拉斯特', MK: 'Skopje|斯科普里;Ohrid|奥赫里德', AL: 'Tirana|地拉那;Berat|培拉特',
    BG: 'Sofia|索菲亚;Veliko Tarnovo|大特尔诺沃;Rila|里拉', RO: 'Bucharest|布加勒斯特;Bran|布朗;Brasov|布拉索夫',
    TR: 'Istanbul|伊斯坦布尔;Cappadocia|卡帕多奇亚;Pamukkale|棉花堡;Konya|科尼亚;Ankara|安卡拉;Kusadasi|库萨达斯;Canakkale|恰纳卡莱;Bolu|博卢;Ephesus|以弗所',
    GE: 'Tbilisi|第比利斯;Kazbegi|卡兹别吉;Mtskheta|姆茨赫塔;Sighnaghi|西格纳吉', AM: 'Yerevan|埃里温;Garni|加尼;Etchmiadzin|埃奇米阿津', AZ: 'Baku|巴库;Sheki|舍基;Gobustan|戈布斯坦;Shamakhi|沙马基',
    UZ: 'Tashkent|塔什干;Samarkand|撒马尔罕;Bukhara|布哈拉;Khiva|希瓦',
    RU: 'Moscow|莫斯科;St. Petersburg|圣彼得堡|ST PETERSBURG;Murmansk|摩尔曼斯克;Teriberka|捷里别尔卡;Irkutsk|伊尔库茨克;Listvyanka|利斯特维扬卡;Olkhon Island|奥利洪岛|OLKHON',
    AE: 'Dubai|迪拜;Abu Dhabi|阿布扎比',
    EG: 'Cairo|开罗;Alexandria|亚历山大;Luxor|卢克索;Aswan|阿斯旺;Abu Simbel|阿布辛贝;Edfu|埃德富;Kom Ombo|康翁波',
    MA: 'Casablanca|卡萨布兰卡;Rabat|拉巴特;Fes|菲斯|FEZ;Chefchaouen|舍夫沙万;Marrakesh|马拉喀什|MARRAKECH;Merzouga|梅尔祖卡;Ouarzazate|瓦尔扎扎特;Ifrane|伊夫兰;Ait Benhaddou|阿伊特本哈杜',
    TN: 'Tunis|突尼斯;Sidi Bou Said|蓝白小镇', MV: 'Malé|马累|MALE',
    DK: 'Copenhagen|哥本哈根', SE: 'Stockholm|斯德哥尔摩;Karlstad|卡尔斯塔德;Kiruna|基律纳',
    NO: 'Oslo|奥斯陆;Bergen|卑尔根;Geiranger|盖朗厄尔;Voss|沃斯;Geilo|耶卢;Lillehammer|利勒哈默尔;Tromsø|特罗姆瑟|TROMSO|TROMS;Senja|塞尼亚岛;Harstad|哈尔斯塔;Kirkenes|希尔克内斯;Lofoten|罗弗敦|SVOLV|STAMSUND|REINE',
    FI: 'Helsinki|赫尔辛基;Rovaniemi|罗瓦涅米;Saariselkä|萨里塞尔卡|SAARISELK;Kemi|凯米;Ranua|拉努阿',
    IS: 'Reykjavik|雷克雅未克;Akureyri|阿克雷里;Selfoss|塞尔福斯;Borgarnes|博尔加内斯;Vík|维克;Jökulsárlón|冰河湖|JOKULSARLON',
  };
  const CITIES = [];
  for (const [cc, list] of Object.entries(CITY_DATA)) {
    for (const item of list.split(';')) {
      const [en, zh, ...alias] = item.split('|');
      const keys = [en, ...alias].map(k => k.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''))
        .map(k => { const e = k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); return new RegExp(`(?<![A-Z])${e}(?:${e})*(?![A-Z])`); });
      CITIES.push({ cc, en, zh, keys });
    }
  }
  // Cities of `countries` named in `text`, in the order they first appear.
  function tripCities(text, countries) {
    const raw = String(text || ''), up = raw.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const want = new Set(countries || []), hits = [];
    for (const c of CITIES) {
      if (want.size && !want.has(c.cc)) continue;
      let at = Infinity;
      for (const re of c.keys) { const m = up.search(re); if (m >= 0 && m < at) at = m; }
      if (c.zh) { const z = raw.indexOf(c.zh); if (z >= 0 && z < at) at = z; }
      if (at < Infinity) hits.push([at, c]);
    }
    return hits.sort((a, b) => a[0] - b[0]).map(([, c]) => ({ cc: c.cc, en: c.en, zh: c.zh }));
  }
  window.TC_tripCities = tripCities;
})();
