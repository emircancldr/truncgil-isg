-- Demo data for the "demo" profile (daily plan, day 10): the main campus of Gaziantep University
-- with Teknopark and two annexes, 46 locations (39 real building outlines from OpenStreetMap and
-- 7 rooms inside them), 9 units, 11 categories, 14 pieces of equipment, 40 users and 150 hazard
-- reports spread over the last 90 days, most of them turned into work orders in every state.
-- Loaded once by DemoDataLoader inside one transaction; the loader then sets the demo password.
-- Only the map is real: people, reports, equipment and the rooms are made up.

SELECT setseed(0.2026);

-- Site and locations -----------------------------------------------------------------------
-- Boundaries come from OpenStreetMap (© OpenStreetMap contributors, ODbL 1.0,
-- openstreetmap.org/copyright), taken on 2026-12-12: the main campus of Gaziantep University
-- (way 255535522) with Teknopark inside it, and two annexes outside the fence, the medical
-- faculty hospital (way 396618918) and the tourism and hotel management school (way 545440864).
-- Every top-level location is a real building outline; the rooms below them are made up and
-- have no outline of their own. Reports, people and equipment are fictional.

INSERT INTO site (code, name, address, boundary)
VALUES ('DEMO', 'Gaziantep Üniversitesi Merkez Yerleşkesi',
        'Üniversite Bulvarı, Şehitkamil / Gaziantep',
        ST_SetSRID(ST_GeomFromGeoJSON('{"type":"MultiPolygon","coordinates":[[[[37.3019001,37.0263911],[37.3037733,37.0263911],[37.3067069,37.0269696],[37.3075785,37.027019],[37.3085528,37.0270162],[37.3097945,37.027008],[37.310826,37.0270519],[37.3110359,37.0271425],[37.3112084,37.027263],[37.311716,37.0277936],[37.313189,37.0296456],[37.3148009,37.0319075],[37.3160125,37.0332053],[37.3162231,37.0335385],[37.3170992,37.0345423],[37.3172186,37.0347895],[37.3177232,37.0352529],[37.3190839,37.03656],[37.3193814,37.0367339],[37.319807,37.0373002],[37.3203274,37.0382294],[37.319742,37.0385962],[37.3200418,37.0392494],[37.3142339,37.0408173],[37.3143036,37.0410192],[37.3146319,37.0419697],[37.3147103,37.0421966],[37.3147512,37.042315],[37.3123633,37.0429803],[37.3077667,37.0442694],[37.3076789,37.0435738],[37.307692,37.0431884],[37.3073828,37.0426196],[37.3076839,37.0396735],[37.3062033,37.0399036],[37.3062877,37.0379695],[37.3079763,37.0384122],[37.3082923,37.0359953],[37.3076731,37.0340083],[37.3096558,37.0338479],[37.3095855,37.0320026],[37.3094948,37.0318361],[37.3084083,37.0315082],[37.3075507,37.0315617],[37.3068922,37.0319889],[37.3055992,37.033038],[37.3049769,37.0343912],[37.3044405,37.0355046],[37.3034376,37.0352228],[37.3046393,37.0318793],[37.3061944,37.0300735],[37.3065832,37.0291282],[37.3019001,37.0263911]]],[[[37.3179428,37.0415843],[37.3196646,37.0411836],[37.3208084,37.0409174],[37.3201506,37.0393555],[37.3169695,37.0401951],[37.317392,37.0404927],[37.3176776,37.0411803],[37.3179428,37.0415843]]],[[[37.290481,37.0255424],[37.2905981,37.0251095],[37.2923851,37.0253383],[37.2930106,37.0254588],[37.2935775,37.0255769],[37.2937993,37.0256482],[37.2936329,37.0258229],[37.2933156,37.0258278],[37.292952,37.025904],[37.2925022,37.0259852],[37.2921263,37.0259877],[37.2908661,37.0256605],[37.290481,37.0255424]]]]}'), 4326));

-- One row per building: code, name, type, QR code and the rings of its OSM outline.
WITH roots (code, name, type, qr, rings) AS (
    VALUES ('TKP', 'Teknopark', 'BUILDING', 'L-5CJZJPWZ5X', '[[[37.3072293,37.0278456],[37.3072834,37.0273021],[37.3075854,37.0273212],[37.3075314,37.0278648],[37.3072293,37.0278456]]]'),
           ('MUH', 'Mühendislik Fakültesi Dekanlık Binası', 'BUILDING', 'L-9XNNKFUMKV', '[[[37.3128803,37.0388414],[37.3128588,37.0388878],[37.3129344,37.0389102],[37.312957,37.038907],[37.3129613,37.0389266],[37.3130646,37.0389121],[37.3130603,37.0388924],[37.3130824,37.0388893],[37.3131426,37.0388494],[37.3131027,37.0388111],[37.3131684,37.0388021],[37.3131334,37.0386384],[37.3131558,37.0386353],[37.3131443,37.0385816],[37.3131219,37.0385847],[37.3131174,37.0385635],[37.3129966,37.0385799],[37.3129929,37.0385628],[37.3128815,37.0385779],[37.3128851,37.0385951],[37.3127637,37.0386116],[37.3127683,37.0386328],[37.3127459,37.0386359],[37.3127574,37.0386896],[37.3127797,37.0386865],[37.3128147,37.0388503],[37.3128803,37.0388414]]]'),
           ('EEM', 'Elektrik ve Elektronik Mühendisliği Binası', 'BUILDING', 'L-STTHTTMG92', '[[[37.3124397,37.0375679],[37.3124285,37.0375177],[37.3126015,37.0374933],[37.3125432,37.0372306],[37.3119081,37.0373203],[37.3119663,37.037583],[37.3123736,37.0375255],[37.3123847,37.0375756],[37.3123423,37.0375816],[37.3123537,37.0376329],[37.3124321,37.0376218],[37.3124375,37.0376462],[37.312064,37.037699],[37.3121037,37.037878],[37.3127267,37.03779],[37.312687,37.037611],[37.3124925,37.0376384],[37.3124871,37.037614],[37.3125379,37.0376068],[37.3125266,37.0375556],[37.3124397,37.0375679]]]'),
           ('EEB', 'Elektrik Elektronik Mühendisliği B Blok', 'BUILDING', 'L-N45BV5G2VX', '[[[37.3127941,37.0382096],[37.3127639,37.0380882],[37.3123058,37.0381608],[37.312336,37.0382822],[37.3127941,37.0382096]]]'),
           ('END', 'Endüstri Mühendisliği', 'BUILDING', 'L-QHQC8EADYD', '[[[37.3135809,37.0380905],[37.3135539,37.0379687],[37.313094,37.0380337],[37.313121,37.0381555],[37.3135809,37.0380905]]]'),
           ('MML', 'Makine Mühendisliği Laboratuvarı', 'BUILDING', 'L-UESJP4SC4K', '[[[37.3148123,37.0373364],[37.3148395,37.0374536],[37.3151517,37.0374074],[37.3151826,37.0375403],[37.3147883,37.0375986],[37.3147303,37.0373485],[37.3143045,37.0374115],[37.3142558,37.0372013],[37.3146815,37.0371384],[37.3146174,37.0368621],[37.314573,37.0368687],[37.3145566,37.0367977],[37.3146009,37.0367911],[37.3145479,37.0365625],[37.3150134,37.0364937],[37.3150605,37.0366968],[37.3146771,37.0367535],[37.314683,37.036779],[37.3147269,37.0367725],[37.3147433,37.0368435],[37.3146995,37.03685],[37.3147055,37.0368759],[37.3150889,37.0368192],[37.3151197,37.0369516],[37.3147362,37.0370083],[37.3147636,37.0371262],[37.3152254,37.037058],[37.3152742,37.0372681],[37.3148123,37.0373364]]]'),
           ('GDM', 'Gıda Mühendisliği', 'BUILDING', 'L-KBBG6XPRRM', '[[[37.3118728,37.0352016],[37.3118356,37.0350338],[37.3112598,37.0351152],[37.311297,37.0352829],[37.3118728,37.0352016]]]'),
           ('GDL', 'Gıda Mühendisliği Laboratuvarı', 'BUILDING', 'L-B2WRDDGF4E', '[[[37.3110521,37.0348044],[37.3111516,37.0352006],[37.3109968,37.0352254],[37.3110024,37.0352473],[37.3108523,37.0352714],[37.3107472,37.0348533],[37.3110521,37.0348044]]]'),
           ('FZK', 'Fizik Mühendisliği', 'BUILDING', 'L-XMKHW5FJUT', '[[[37.3146968,37.0339249],[37.3144296,37.0339636],[37.3144398,37.0340082],[37.3141151,37.0340552],[37.3141092,37.0340295],[37.3140045,37.0340446],[37.3140104,37.0340704],[37.313746,37.0341086],[37.313716,37.0339769],[37.3139804,37.0339386],[37.3139863,37.0339646],[37.314091,37.0339495],[37.3140851,37.0339234],[37.3141943,37.0339076],[37.3141844,37.0338639],[37.3146671,37.033794],[37.3146968,37.0339249]]]'),
           ('TKS', 'Tekstil Mühendisliği', 'BUILDING', 'L-WNXHEYJAWF', '[[[37.3139332,37.0335779],[37.3138746,37.0335875],[37.3139151,37.0337436],[37.3145288,37.0336423],[37.3144884,37.0334862],[37.31397,37.0335718],[37.3139507,37.0334972],[37.3143291,37.0334347],[37.3142769,37.0332334],[37.3136101,37.0333435],[37.3136623,37.0335448],[37.3139139,37.0335033],[37.3139332,37.0335779]]]'),
           ('INS', 'İnşaat Mühendisliği ve Mimarlık Fakültesi', 'BUILDING', 'L-MYHJJU2M9T', '[[[37.3121191,37.0391572],[37.3124725,37.0391034],[37.3123981,37.038792],[37.3122661,37.0387205],[37.3118687,37.038781],[37.3119348,37.0390577],[37.3117902,37.0390797],[37.3118181,37.0391953],[37.3120025,37.0392949],[37.3121467,37.0392726],[37.3121191,37.0391572]],[[37.3120467,37.0389988],[37.3121461,37.0390525],[37.3123277,37.0390248],[37.3122861,37.0388508],[37.312239,37.0388252],[37.3120135,37.0388596],[37.3120467,37.0389988]]]'),
           ('MMR', 'Mimarlık Fakültesi', 'BUILDING', 'L-6V3ZRJXQ5R', '[[[37.3102821,37.0318774],[37.3104101,37.0318536],[37.3104629,37.0320345],[37.3108493,37.0319627],[37.3108839,37.0320812],[37.3105861,37.0321365],[37.3106138,37.0322316],[37.3109042,37.0321777],[37.3109619,37.0323756],[37.3105857,37.0324455],[37.3106046,37.0325102],[37.310451,37.0325388],[37.3104305,37.0324684],[37.3100231,37.0325442],[37.3099926,37.0324398],[37.3100669,37.032426],[37.3100297,37.0322987],[37.3101683,37.0322729],[37.3101826,37.0323219],[37.3105119,37.0322606],[37.3104786,37.0321465],[37.3103667,37.0321673],[37.3102821,37.0318774]]]'),
           ('FEN', 'Fen Edebiyat Fakültesi', 'BUILDING', 'L-NFH6HX9WX5', '[[[37.314898,37.0389081],[37.3148936,37.038889],[37.3151336,37.0388535],[37.3151736,37.0390256],[37.3149336,37.0390611],[37.3149218,37.0390106],[37.3148835,37.0390163],[37.3149137,37.0391465],[37.3145668,37.0391979],[37.3145242,37.0390144],[37.3144414,37.0390267],[37.3144533,37.0390778],[37.3144994,37.039071],[37.3145301,37.0392033],[37.314374,37.0392264],[37.3143531,37.0392295],[37.3140874,37.0392688],[37.3140567,37.0391365],[37.3140746,37.0391339],[37.3140526,37.0390394],[37.3140411,37.0390411],[37.3140276,37.0390337],[37.3140207,37.039004],[37.3138984,37.0390221],[37.3139074,37.0390609],[37.3134331,37.039131],[37.3134028,37.0390005],[37.3138771,37.0389303],[37.31389,37.0389859],[37.3140123,37.0389678],[37.3140014,37.0389207],[37.31401,37.0389106],[37.3140569,37.0389037],[37.31407,37.038911],[37.3140741,37.0389286],[37.3141052,37.038924],[37.3140991,37.0388974],[37.3144301,37.0388484],[37.3144605,37.038979],[37.3143004,37.0390027],[37.3143147,37.0390643],[37.314388,37.0390535],[37.3143797,37.0390175],[37.3145201,37.0389968],[37.3145028,37.0389224],[37.3148497,37.038871],[37.3148597,37.0389137],[37.314898,37.0389081]],[[37.3142771,37.0391039],[37.3142551,37.0390094],[37.3141294,37.039028],[37.3141233,37.0390017],[37.3140922,37.0390063],[37.3140963,37.0390239],[37.3140873,37.0390342],[37.3140841,37.0390347],[37.3141061,37.0391292],[37.3142771,37.0391039]]]'),
           ('BYE', 'Biyoloji Ek Binası', 'BUILDING', 'L-PRGQHRYZKA', '[[[37.3141837,37.0344481],[37.3142268,37.0346179],[37.3143529,37.0345944],[37.3143142,37.0344216],[37.3141837,37.0344481]]]'),
           ('IIB', 'İktisadi ve İdari Bilimler Fakültesi', 'BUILDING', 'L-KEQBKUPJRH', '[[[37.3107191,37.0328526],[37.3108359,37.0332962],[37.3107863,37.0333047],[37.3108005,37.0333414],[37.3112075,37.033268],[37.3112146,37.0333019],[37.3113491,37.0332764],[37.311388,37.0334347],[37.3112712,37.0334573],[37.3112748,37.0335053],[37.3108359,37.0335816],[37.3108076,37.033542],[37.3107297,37.0335392],[37.3105386,37.0335646],[37.3104997,37.0334205],[37.3107651,37.0333782],[37.3107403,37.0333301],[37.3106837,37.0333358],[37.3106589,37.0332086],[37.3105421,37.0332312],[37.3104678,37.033008],[37.3106058,37.0329826],[37.310574,37.0328724],[37.3107191,37.0328526]]]'),
           ('HUK', 'Hukuk Fakültesi', 'BUILDING', 'L-UXEF8BVA23', '[[[37.3129558,37.0315367],[37.3132079,37.0321556],[37.3136022,37.0320464],[37.3137417,37.0321491],[37.3130577,37.0323568],[37.3127224,37.0315881],[37.3129558,37.0315367]]]'),
           ('EGT', 'Eğitim Fakültesi', 'BUILDING', 'L-6PXNZGUJYH', '[[[37.3122665,37.0329001],[37.3123077,37.0330766],[37.3124886,37.0330497],[37.3124939,37.0330721],[37.3124606,37.033077],[37.3124966,37.0332313],[37.3124627,37.0332363],[37.3124585,37.0332183],[37.3122855,37.033244],[37.312322,37.0334002],[37.3124949,37.0333744],[37.3124908,37.0333569],[37.3125247,37.0333519],[37.312561,37.033507],[37.3125941,37.0335021],[37.3125992,37.033524],[37.3124184,37.0335509],[37.3124597,37.0337276],[37.3132577,37.0336089],[37.3132519,37.0335839],[37.313257,37.03358],[37.3132689,37.0335656],[37.3132766,37.0335495],[37.3132798,37.0335324],[37.3132783,37.0335152],[37.3132723,37.0334987],[37.3132619,37.0334836],[37.3132477,37.0334706],[37.3132304,37.0334604],[37.3132224,37.0334576],[37.3132165,37.0334321],[37.3129557,37.0334709],[37.3126949,37.0335097],[37.3126898,37.0334878],[37.3127225,37.0334829],[37.3126723,37.033268],[37.3126221,37.033053],[37.312589,37.0330579],[37.3125837,37.0330355],[37.3128594,37.0329945],[37.3131057,37.0329578],[37.3131001,37.0329341],[37.3131053,37.0329301],[37.3131171,37.0329157],[37.3131248,37.0328996],[37.313128,37.0328826],[37.3131266,37.0328654],[37.3131205,37.0328488],[37.3131101,37.0328337],[37.3130959,37.0328208],[37.3130786,37.0328105],[37.3130706,37.0328077],[37.3130645,37.0327813],[37.3122665,37.0329001]]]'),
           ('ILH', 'İlahiyat Fakültesi', 'BUILDING', 'L-DY8ARHGJTV', '[[[37.3136837,37.0329106],[37.3134779,37.0329399],[37.3133923,37.0325563],[37.314289,37.0324287],[37.3143746,37.0328124],[37.3141652,37.0328421],[37.3141624,37.0328235],[37.3141573,37.0328052],[37.3141501,37.0327873],[37.3141407,37.0327701],[37.3141294,37.0327537],[37.3141161,37.0327382],[37.3141011,37.0327238],[37.3140844,37.0327106],[37.3140662,37.0326987],[37.3140466,37.0326883],[37.3140259,37.0326794],[37.3140043,37.0326721],[37.3139818,37.0326666],[37.3139588,37.0326627],[37.3139355,37.0326606],[37.313912,37.0326604],[37.3138885,37.0326619],[37.3138654,37.0326652],[37.3138428,37.0326702],[37.3138208,37.032677],[37.3137998,37.0326853],[37.3137799,37.0326953],[37.3137612,37.0327067],[37.313744,37.0327195],[37.3137284,37.0327335],[37.3137146,37.0327487],[37.3137027,37.0327649],[37.3136927,37.0327819],[37.3136848,37.0327995],[37.3136791,37.0328177],[37.3136755,37.0328363],[37.3136742,37.032855],[37.3136752,37.0328738],[37.3136783,37.0328923],[37.3136837,37.0329106]]]'),
           ('YDY', 'Yabancı Diller Yüksekokulu', 'BUILDING', 'L-HUFKQY3VBC', '[[[37.3122951,37.0349875],[37.3120696,37.0350193],[37.312099,37.0351516],[37.3125432,37.0350889],[37.3125138,37.0349565],[37.3123392,37.0349812],[37.3123219,37.0349029],[37.3124965,37.0348782],[37.3124672,37.0347459],[37.312023,37.0348087],[37.3120524,37.034941],[37.3122777,37.0349092],[37.3122951,37.0349875]]]'),
           ('HZE', 'Hazırlık Ek Binası', 'BUILDING', 'L-GYU5GRRUZJ', '[[[37.3118191,37.0341528],[37.3123756,37.0340666],[37.3123359,37.0339031],[37.3117794,37.0339893],[37.3118191,37.0341528]]]'),
           ('MDR', 'Merkezi Derslik', 'BUILDING', 'L-AGYZ7ZFVSH', '[[[37.3132709,37.037261],[37.3132498,37.0373985],[37.3132968,37.0374237],[37.3134745,37.0373992],[37.3135056,37.0373622],[37.3134763,37.0373073],[37.3138953,37.0372416],[37.3138884,37.0372138],[37.3139558,37.0372032],[37.3139626,37.037231],[37.3140385,37.0372191],[37.3140013,37.0370679],[37.3139254,37.0370798],[37.3139323,37.0371077],[37.3138649,37.0371183],[37.3138581,37.0370904],[37.3134501,37.0371543],[37.3134589,37.0370971],[37.313412,37.037072],[37.3132348,37.037096],[37.3132032,37.0371336],[37.3132709,37.037261]]]'),
           ('D75', '75. Yıl Dersliği', 'BUILDING', 'L-Z4PAXHD58S', '[[[37.3132367,37.0343655],[37.3126788,37.0344554],[37.3126359,37.0342691],[37.3130543,37.0342156],[37.3130328,37.0341214],[37.3127834,37.0341599],[37.3127485,37.0339801],[37.3131321,37.0339244],[37.3131535,37.0340786],[37.3131589,37.0341043],[37.3130945,37.0341171],[37.3131079,37.0342092],[37.3131911,37.0341942],[37.3132367,37.0343655]]]'),
           ('UZE', 'Uzaktan Eğitim', 'BUILDING', 'L-WF6GY242GM', '[[[37.3137505,37.034707],[37.3138904,37.034683],[37.3138955,37.0347029],[37.3139919,37.0346871],[37.3139873,37.034666],[37.3141051,37.034648],[37.3140888,37.034589],[37.3139732,37.0346058],[37.3139496,37.0345062],[37.3137087,37.0345452],[37.3137505,37.034707]]]'),
           ('OGR', 'Öğrenci İşleri Daire Başkanlığı', 'BUILDING', 'L-KYV4NU895N', '[[[37.3139526,37.0353477],[37.3139269,37.0352403],[37.3129093,37.0353952],[37.3129733,37.0356632],[37.3133967,37.0355987],[37.3133584,37.0354382],[37.3139526,37.0353477]]]'),
           ('BIM', 'Bilgi İşlem Merkezi', 'BUILDING', 'L-3TKZAQTPD6', '[[[37.3120454,37.0383938],[37.3120012,37.0382248],[37.3120672,37.0382138],[37.3120339,37.0380864],[37.3118103,37.0379687],[37.3116506,37.0379953],[37.3116645,37.0380484],[37.311453,37.0380837],[37.3114987,37.0382582],[37.3117101,37.0382229],[37.3117836,37.038261],[37.3118278,37.0384301],[37.3120454,37.0383938]]]'),
           ('KTP', 'Kütüphane', 'BUILDING', 'L-2CQMMTYZWH', '[[[37.3117979,37.0356737],[37.3118147,37.0357479],[37.311878,37.0357388],[37.311896,37.0358179],[37.3118517,37.0358243],[37.3118621,37.0358699],[37.312123,37.0358322],[37.3121527,37.0359628],[37.3118917,37.0360006],[37.3119284,37.0361619],[37.3118024,37.0361801],[37.3117658,37.0360188],[37.3113691,37.0360762],[37.3113643,37.0360546],[37.3112795,37.0360669],[37.3112498,37.0359364],[37.3117313,37.0358668],[37.3117258,37.0358426],[37.3116943,37.0358471],[37.3116763,37.0357679],[37.3117304,37.0357601],[37.3116935,37.0355976],[37.3117778,37.0355854],[37.3117891,37.035635],[37.3118108,37.0356318],[37.3118058,37.0356098],[37.3118354,37.0356055],[37.3118281,37.035573],[37.3120856,37.0355358],[37.3121192,37.0356836],[37.3118616,37.0357208],[37.3118543,37.0356886],[37.3118246,37.0356929],[37.3118196,37.0356706],[37.3117979,37.0356737]]]'),
           ('YMK', 'Yemekhane Binası', 'BUILDING', 'L-RSZ6K9HM6Z', '[[[37.3128104,37.0362452],[37.3124182,37.036305],[37.3124583,37.0364724],[37.3124005,37.0364812],[37.3124277,37.0365949],[37.3125342,37.0365786],[37.3125466,37.0366307],[37.312498,37.0366381],[37.312517,37.0367175],[37.3126562,37.0366962],[37.3126658,37.0367365],[37.3127432,37.0367246],[37.3127568,37.0367811],[37.3129827,37.0367467],[37.3128704,37.0362779],[37.3128603,37.0362788],[37.3128502,37.0362781],[37.3128405,37.0362758],[37.3128315,37.0362719],[37.3128238,37.0362666],[37.3128175,37.0362603],[37.312813,37.036253],[37.3128104,37.0362452]]]'),
           ('TIP', 'Tıp Fakültesi', 'BUILDING', 'L-NXRJB4FQ7Y', '[[[37.3149125,37.0398111],[37.3148546,37.0395479],[37.315185,37.0395016],[37.3152429,37.0397649],[37.3149125,37.0398111]]]'),
           ('TPE', 'Tıp Fakültesi Ek Binası', 'BUILDING', 'L-6UUYMBJFEU', '[[[37.3159647,37.039856],[37.3159056,37.0398641],[37.3159181,37.0399224],[37.3159925,37.0399122],[37.3160023,37.0399582],[37.3156388,37.0400078],[37.3156697,37.0401519],[37.3163575,37.0400581],[37.3163267,37.039914],[37.3160635,37.0399499],[37.3160537,37.0399039],[37.3161279,37.0398938],[37.3161154,37.0398355],[37.3160106,37.0398498],[37.3159974,37.0397881],[37.3160884,37.0397756],[37.3160408,37.0395537],[37.3159522,37.0395659],[37.3159426,37.0395211],[37.3160313,37.039509],[37.3159836,37.0392863],[37.3159102,37.0392963],[37.3158982,37.0392413],[37.3158752,37.0392383],[37.315852,37.0392361],[37.3158288,37.0392348],[37.3158055,37.0392344],[37.3157822,37.039235],[37.3157589,37.0392364],[37.3157358,37.0392386],[37.3157128,37.0392418],[37.31569,37.0392459],[37.3156675,37.0392508],[37.3156454,37.0392566],[37.3156236,37.0392632],[37.3156022,37.0392706],[37.3155813,37.0392788],[37.3155609,37.0392879],[37.3155721,37.0393424],[37.3154984,37.0393524],[37.3155404,37.0395487],[37.3156287,37.0395366],[37.3156497,37.0396345],[37.3155614,37.0396466],[37.3156032,37.0398418],[37.3158184,37.0398125],[37.3158052,37.0397507],[37.3158612,37.039743],[37.3158744,37.0398049],[37.3159515,37.0397943],[37.3159647,37.039856]]]'),
           ('TPD', 'Tıp Fakültesi Dekanlığı', 'BUILDING', 'L-6JU8E2Z5EX', '[[[37.3175899,37.0396539],[37.3175725,37.0395243],[37.3175792,37.0394719],[37.3175524,37.0393134],[37.3174813,37.0392599],[37.3174424,37.039155],[37.3170991,37.0392064],[37.3172064,37.0397438],[37.3175899,37.0396539]]]'),
           ('KNS', 'Konservatuar Bölümü', 'BUILDING', 'L-43VDPDYTZ2', '[[[37.3152501,37.0383321],[37.3152109,37.0381547],[37.3158251,37.0380681],[37.3158643,37.0382455],[37.3155,37.0382968],[37.3155094,37.0383395],[37.31557,37.0383309],[37.3155795,37.0383738],[37.3153981,37.0383993],[37.3153886,37.0383565],[37.3154491,37.038348],[37.3154397,37.0383053],[37.3152501,37.0383321]]]'),
           ('MYA', 'MYO A Blok', 'BUILDING', 'L-2JHCQBGCY5', '[[[37.3176256,37.0385973],[37.3176783,37.0386635],[37.3177039,37.0386506],[37.3178724,37.0388627],[37.3180359,37.0387799],[37.3178732,37.0385752],[37.3179185,37.0385523],[37.3180812,37.0387571],[37.3182389,37.0386772],[37.3180178,37.0383988],[37.3176256,37.0385973]]]'),
           ('MYB', 'MYO B Blok', 'BUILDING', 'L-HZGMNU76MJ', '[[[37.318616,37.0392617],[37.318563,37.0391956],[37.3185375,37.0392087],[37.318368,37.038997],[37.3182048,37.0390803],[37.3183685,37.0392846],[37.3183233,37.0393076],[37.3181597,37.0391033],[37.3180023,37.0391836],[37.3182247,37.0394614],[37.318616,37.0392617]]]'),
           ('MVR', 'Mâvera Kongre ve Sanat Merkezi', 'BUILDING', 'L-8FNCGN9QR4', '[[[37.3178562,37.0372862],[37.3177601,37.0373829],[37.3179692,37.0375153],[37.3180698,37.0377193],[37.3182178,37.0376728],[37.3183034,37.0377271],[37.3187329,37.0372952],[37.3181896,37.036951],[37.3181337,37.0370072],[37.3178081,37.0363471],[37.3174488,37.03646],[37.3178562,37.0372862]]]'),
           ('AKM', 'Atatürk Kültür Merkezi', 'BUILDING', 'L-KE38PY73PK', '[[[37.316162,37.0385028],[37.3165063,37.0384543],[37.3164038,37.0379907],[37.3160596,37.0380391],[37.3161004,37.0382241],[37.3160065,37.0382373],[37.3160507,37.038437],[37.3161446,37.0384237],[37.316162,37.0385028]]]'),
           ('SPR', 'Sporium', 'BUILDING', 'L-YV3GWTP8HR', '[[[37.3135238,37.0406651],[37.3131195,37.0407571],[37.3131499,37.0408424],[37.3131029,37.0408811],[37.3128881,37.04093],[37.3128254,37.0409162],[37.312795,37.0408309],[37.3123896,37.0409231],[37.3122655,37.0405754],[37.3124729,37.0405282],[37.3124391,37.0404337],[37.3131594,37.0402699],[37.3131932,37.0403644],[37.3133997,37.0403174],[37.3135238,37.0406651]]]'),
           ('AMF', 'Açık Hava Sahnesi (Amfi Tiyatro)', 'OUTDOOR', 'L-QX26PJ8UXJ', '[[[37.3156121,37.0340771],[37.3159017,37.0339906],[37.3158697,37.0339223],[37.3161293,37.0338447],[37.3161613,37.033913],[37.3164515,37.0338263],[37.3164691,37.0338639],[37.3164814,37.0339029],[37.3164881,37.0339427],[37.3164892,37.0339828],[37.3164846,37.0340229],[37.3164745,37.0340622],[37.3164589,37.0341004],[37.316438,37.034137],[37.3164122,37.0341714],[37.3163816,37.0342034],[37.3163468,37.0342324],[37.3163082,37.0342581],[37.3162661,37.0342802],[37.3162213,37.0342984],[37.3161741,37.0343125],[37.3161253,37.0343223],[37.3160755,37.0343277],[37.3160251,37.0343285],[37.315975,37.0343249],[37.3159257,37.0343168],[37.3158779,37.0343044],[37.3158321,37.0342877],[37.3157889,37.0342671],[37.3157489,37.0342427],[37.3157125,37.0342149],[37.3156803,37.0341841],[37.3156526,37.0341505],[37.3156298,37.0341147],[37.3156121,37.0340771]]]'),
           ('HST', 'Tıp Fakültesi Hastanesi', 'BUILDING', 'L-XZ67QW7EAF', '[[[37.3179428,37.0415843],[37.3196646,37.0411836],[37.3208084,37.0409174],[37.3201506,37.0393555],[37.3169695,37.0401951],[37.317392,37.0404927],[37.3176776,37.0411803],[37.3179428,37.0415843]]]'),
           ('TOM', 'Turizm Otelcilik Meslek Yüksekokulu', 'BUILDING', 'L-KFW4EB7D7A', '[[[37.290481,37.0255424],[37.2905981,37.0251095],[37.2923851,37.0253383],[37.2930106,37.0254588],[37.2935775,37.0255769],[37.2937993,37.0256482],[37.2936329,37.0258229],[37.2933156,37.0258278],[37.292952,37.025904],[37.2925022,37.0259852],[37.2921263,37.0259877],[37.2908661,37.0256605],[37.290481,37.0255424]]]')),
     rows AS (SELECT uuidv7() AS id, roots.* FROM roots)
INSERT INTO location (id, site_id, path, code, qr_code, name, type, area)
SELECT r.id, s.id, text2ltree(replace(CAST(r.id AS text), '-', '')), r.code, r.qr, r.name, r.type,
       ST_SetSRID(ST_GeomFromGeoJSON('{"type":"Polygon","coordinates":' || r.rings || '}'), 4326)
FROM rows r CROSS JOIN site s
WHERE s.code = 'DEMO';

-- Rooms and workshops inside the buildings, without an outline: a pin in them falls in the
-- building around them.
WITH kids (parent, code, name, type, qr) AS (
    VALUES ('TKP', 'TKP-ATL', 'Prototip Atölyesi', 'ZONE', 'L-GHTVFBG7CJ'),
           ('MML', 'MML-PRS', 'Pres ve Şekillendirme Laboratuvarı', 'LINE', 'L-HG5JUJUAV5'),
           ('MML', 'MML-KYN', 'Kaynak Atölyesi', 'ZONE', 'L-W892Z4XGPC'),
           ('EEM', 'EEM-PNO', 'Ana Dağıtım Pano Odası', 'ROOM', 'L-FKUVWWQ7Z2'),
           ('YMK', 'YMK-DPO', 'Erzak Deposu', 'ROOM', 'L-DW7DKQMUK8'),
           ('HST', 'HST-KZN', 'Kazan Dairesi', 'ROOM', 'L-5NRAKTMS8M'),
           ('HST', 'HST-KMP', 'Medikal Gaz ve Kompresör Odası', 'ROOM', 'L-BMAQK65UA5')),
     rows AS (SELECT uuidv7() AS id, kids.* FROM kids)
INSERT INTO location (id, site_id, parent_id, path, code, qr_code, name, type)
SELECT r.id, p.site_id, p.id, p.path || text2ltree(replace(CAST(r.id AS text), '-', '')),
       r.code, r.qr, r.name, r.type
FROM rows r
JOIN location p ON p.code = r.parent
JOIN site s ON s.id = p.site_id AND s.code = 'DEMO';


-- Units, categories and equipment ----------------------------------------------------------

INSERT INTO unit (code, name, type)
VALUES ('ELK', 'Elektrik Bakım', 'UNIT'),
       ('MEK', 'Mekanik Bakım', 'UNIT'),
       ('OTM', 'Otomasyon ve Enstrümantasyon', 'UNIT'),
       ('BT', 'Bilgi Teknolojileri', 'UNIT'),
       ('TES', 'Yapı ve Tesis Bakım', 'UNIT'),
       ('YNG', 'Yangın ve Acil Durum', 'UNIT'),
       ('YRD', 'Yardımcı Tesisler', 'UNIT'),
       ('DEP', 'Depo ve Lojistik', 'UNIT'),
       ('CEV', 'Çevre ve Temizlik', 'UNIT')
ON CONFLICT (code) DO NOTHING;

CREATE TEMPORARY TABLE demo_category (code varchar(32), name varchar(200), unit varchar(32),
    priority varchar(2), description text[], resolution text) ON COMMIT DROP;

INSERT INTO demo_category
VALUES ('ELK-KBL', 'Açıkta kablo ve pano', 'ELK', 'P1',
        ARRAY['Pano kapağı açık bırakılmış, iletkenler açıkta.',
              'Makine besleme kablosunun izolesi soyulmuş.',
              'Priz yuvası yanmış, kablo ucu dışarıda.'],
        'Kablo değiştirildi, pano kapağı kilitlendi ve izolasyon ölçümü yapıldı.'),
       ('ELK-AYD', 'Aydınlatma arızası', 'ELK', 'P3',
        ARRAY['Geçiş yolundaki armatürler yanmıyor, alan karanlık.',
              'Acil çıkış aydınlatması çalışmıyor.'],
        'Arızalı armatürler LED armatürle değiştirildi.'),
       ('MEK-KRY', 'Makine koruyucusu hasarı', 'MEK', 'P2',
        ARRAY['Pres koruyucu kapağının menteşesi kırık, kapak açık kalıyor.',
              'Konveyör kayış koruyucusu sökülmüş, takılmamış.',
              'Işık perdesi devre dışı bırakılmış.'],
        'Koruyucu onarıldı, emniyet anahtarı test edildi.'),
       ('MEK-SZN', 'Hidrolik ve pnömatik kaçak', 'MEK', 'P2',
        ARRAY['Hidrolik hortumdan yağ sızıyor, zemin kaygan.',
              'Pnömatik bağlantıdan sürekli hava kaçağı sesi geliyor.'],
        'Hortum ve rakorlar yenilendi, sızıntı kontrol edildi.'),
       ('OTM-SNS', 'Sensör ve kontrol paneli', 'OTM', 'P3',
        ARRAY['Acil stop butonuna basınca hat durmuyor.',
              'Kapı emniyet sensörü yanlış konumda, hat kapı açıkken çalışıyor.'],
        'Sensör ayarlandı, emniyet devresi doğrulandı.'),
       ('BT-AG', 'Ağ, kamera ve kartlı geçiş', 'BT', 'P4',
        ARRAY['Girişteki güvenlik kamerası görüntü vermiyor.',
              'Kartlı geçiş turnikesi açık kalıyor.'],
        'Cihaz değiştirildi, kayıt kontrol edildi.'),
       ('TES-KRK', 'Korkuluk, merdiven ve zemin', 'TES', 'P2',
        ARRAY['Platform korkuluğunun bir bölümü eksik.',
              'Merdiven basamağı kırık, kaymaz bant kopmuş.',
              'Zeminde çukur oluşmuş, servis aracı geçişinde sarsıntı var.'],
        'Korkuluk ve basamak onarıldı, zemin yamandı.'),
       ('YNG-EKP', 'Yangın ekipmanı', 'YNG', 'P1',
        ARRAY['Yangın söndürücünün basıncı kırmızı bölgede.',
              'Yangın dolabının önü paletlerle kapatılmış.',
              'Sprinkler başlığı hasarlı.'],
        'Ekipman yenilendi, erişim yolu açıldı ve kontrol kartı güncellendi.'),
       ('YRD-BSN', 'Basınçlı hava, buhar ve kazan', 'YRD', 'P2',
        ARRAY['Kazan dairesinde buhar kaçağı var.',
              'Kompresör emniyet ventili sürekli öttürüyor.'],
        'Conta değiştirildi, basınç testi yapıldı.'),
       ('DEP-IST', 'Raf, istif ve forklift', 'DEP', 'P2',
        ARRAY['Raf ayağı forklift çarpması sonucu eğilmiş.',
              'Paletler üç kat üst üste dengesiz istiflenmiş.',
              'İstif makinesinin geri vites uyarı sesi çalışmıyor.'],
        'Raf ayağı değiştirildi, istif düzeni sağlandı.'),
       ('CEV-KMY', 'Kimyasal dökülme ve kaygan zemin', 'CEV', 'P1',
        ARRAY['Boya kimyasalı zemine dökülmüş, buhar kokusu var.',
              'Atık yağ variller etrafına taşmış.'],
        'Dökülme emici malzemeyle temizlendi, atıklar lisanslı firmaya verildi.');

INSERT INTO category (code, name, default_unit_id, default_priority)
SELECT c.code, c.name, u.id, c.priority
FROM demo_category c JOIN unit u ON u.code = c.unit
ON CONFLICT (code) DO NOTHING;

INSERT INTO equipment (location_id, unit_id, code, qr_code, name, type, criticality)
SELECT l.id, u.id, e.code, e.qr, e.name, e.type, e.criticality
FROM (VALUES ('MML-PRS', 'MEK', 'PRS-01', 'E-DMPRS22345', '100 ton hidrolik test presi', 'Pres', 'CRITICAL'),
             ('EEM-PNO', 'ELK', 'EP-01', 'E-DMEP223456', 'EEM binası ana dağıtım panosu', 'Elektrik panosu', 'HIGH'),
             ('MML-PRS', 'MEK', 'PRS-02', 'E-DMPRS22346', 'Eksantrik şekillendirme presi', 'Pres', 'CRITICAL'),
             ('TKP-ATL', 'OTM', 'PLC-02', 'E-DMPKC22347', 'Prototip hattı kontrol paneli', 'PLC', 'HIGH'),
             ('MML-KYN', 'MEK', 'KYN-R1', 'E-DMKYN2R348', 'Kaynak robotu hücresi', 'Robot', 'HIGH'),
             ('TKP-ATL', 'CEV', 'BYH-K1', 'E-DMBYH2K349', 'Boya ve kaplama kabini', 'Kabin', 'HIGH'),
             ('YMK-DPO', 'DEP', 'FRK-03', 'E-DMFRK22352', 'Akülü istif makinesi', 'Forklift', 'MEDIUM'),
             ('YMK-DPO', 'DEP', 'RAF-12', 'E-DMRAF22353', 'Erzak deposu raf sırası 12', 'Raf', 'MEDIUM'),
             ('TKP', 'BT', 'KMR-07', 'E-DMKMR22354', 'Teknopark giriş güvenlik kamerası', 'Kamera', 'LOW'),
             ('HST-KZN', 'YRD', 'KZN-01', 'E-DMKZN22355', 'Buhar kazanı', 'Kazan', 'CRITICAL'),
             ('HST-KMP', 'YRD', 'KMP-K1', 'E-DMKMP2K356', 'Vidalı kompresör K1', 'Kompresör', 'HIGH'),
             ('MML-KYN', 'YNG', 'YD-04', 'E-DMYD223457', 'Yangın dolabı 4', 'Yangın dolabı', 'HIGH'),
             ('KTP', 'YNG', 'YSC-11', 'E-DMYSC22358', 'Yangın söndürücü 11', 'Söndürücü', 'MEDIUM'),
             ('YMK', 'ELK', 'EP-09', 'E-DMEP923459', 'Yemekhane tali panosu', 'Elektrik panosu', 'MEDIUM'))
         AS e (location, unit, code, qr, name, type, criticality)
JOIN location l ON l.code = e.location
JOIN site s ON s.id = l.site_id AND s.code = 'DEMO'
JOIN unit u ON u.code = e.unit
ON CONFLICT (code) DO NOTHING;

-- People -----------------------------------------------------------------------------------

CREATE TEMPORARY TABLE demo_people (employee_no varchar(32), full_name varchar(200),
    job_title varchar(120), roles text[], unit varchar(32), member_role varchar(16))
    ON COMMIT DROP;

INSERT INTO demo_people
VALUES ('isg1', 'Selin Aydın', 'İSG Müdürü', ARRAY['EMPLOYEE', 'OHS_SPECIALIST', 'EXECUTIVE'], NULL, NULL),
       ('isg2', 'Murat Kaya', 'İş Güvenliği Uzmanı (A)', ARRAY['EMPLOYEE', 'OHS_SPECIALIST'], NULL, NULL),
       ('isg3', 'Elif Şahin', 'İş Güvenliği Uzmanı (B)', ARRAY['EMPLOYEE', 'OHS_SPECIALIST'], NULL, NULL),
       ('yonetim1', 'Kemal Arslan', 'Yapı İşleri ve Teknik Daire Başkanı', ARRAY['EMPLOYEE', 'EXECUTIVE'], NULL, NULL),
       ('yonetim2', 'Ayşe Doğan', 'Teknik İşler Müdürü', ARRAY['EMPLOYEE', 'EXECUTIVE'], NULL, NULL),
       ('sorumlu.elk', 'Hakan Yıldız', 'Elektrik Bakım Şefi', ARRAY['EMPLOYEE'], 'ELK', 'MANAGER'),
       ('sorumlu.mek', 'Serkan Öztürk', 'Mekanik Bakım Şefi', ARRAY['EMPLOYEE'], 'MEK', 'MANAGER'),
       ('sorumlu.otm', 'Burak Çelik', 'Otomasyon Şefi', ARRAY['EMPLOYEE'], 'OTM', 'MANAGER'),
       ('sorumlu.bt', 'Zeynep Koç', 'BT Sorumlusu', ARRAY['EMPLOYEE'], 'BT', 'MANAGER'),
       ('sorumlu.tes', 'Mehmet Kurt', 'Tesis Bakım Şefi', ARRAY['EMPLOYEE'], 'TES', 'MANAGER'),
       ('sorumlu.yng', 'Ali Erdem', 'İtfaiye Amiri', ARRAY['EMPLOYEE'], 'YNG', 'MANAGER'),
       ('sorumlu.yrd', 'Cem Aksoy', 'Yardımcı Tesisler Şefi', ARRAY['EMPLOYEE'], 'YRD', 'MANAGER'),
       ('sorumlu.dep', 'Fatma Polat', 'Depo Şefi', ARRAY['EMPLOYEE'], 'DEP', 'MANAGER'),
       ('sorumlu.cev', 'Deniz Güneş', 'Çevre Sorumlusu', ARRAY['EMPLOYEE'], 'CEV', 'MANAGER'),
       ('personel.elk1', 'Okan Tekin', 'Elektrik Teknisyeni', ARRAY['EMPLOYEE'], 'ELK', 'STAFF'),
       ('personel.elk2', 'Emre Bulut', 'Elektrik Teknisyeni', ARRAY['EMPLOYEE'], 'ELK', 'STAFF'),
       ('personel.mek1', 'Volkan Acar', 'Mekanik Bakım Ustası', ARRAY['EMPLOYEE'], 'MEK', 'STAFF'),
       ('personel.mek2', 'Tolga Kılıç', 'Bakım Teknisyeni', ARRAY['EMPLOYEE'], 'MEK', 'STAFF'),
       ('personel.otm1', 'Gökhan Eren', 'Otomasyon Teknisyeni', ARRAY['EMPLOYEE'], 'OTM', 'STAFF'),
       ('personel.otm2', 'Sibel Uçar', 'Enstrüman Teknisyeni', ARRAY['EMPLOYEE'], 'OTM', 'STAFF'),
       ('personel.bt1', 'Kaan Demir', 'BT Destek Uzmanı', ARRAY['EMPLOYEE'], 'BT', 'STAFF'),
       ('personel.bt2', 'İrem Tan', 'Ağ Teknisyeni', ARRAY['EMPLOYEE'], 'BT', 'STAFF'),
       ('personel.tes1', 'Hüseyin Şen', 'Tesis Bakım Personeli', ARRAY['EMPLOYEE'], 'TES', 'STAFF'),
       ('personel.tes2', 'Recep Avcı', 'İnşaat Ustası', ARRAY['EMPLOYEE'], 'TES', 'STAFF'),
       ('personel.yng1', 'Uğur Yalçın', 'İtfaiye Eri', ARRAY['EMPLOYEE'], 'YNG', 'STAFF'),
       ('personel.yng2', 'Barış Keskin', 'Acil Durum Ekip Üyesi', ARRAY['EMPLOYEE'], 'YNG', 'STAFF'),
       ('personel.yrd1', 'Ercan Toprak', 'Kazan Operatörü', ARRAY['EMPLOYEE'], 'YRD', 'STAFF'),
       ('personel.yrd2', 'Nihat Özer', 'Kompresör Teknisyeni', ARRAY['EMPLOYEE'], 'YRD', 'STAFF'),
       ('personel.dep1', 'Yusuf Işık', 'Forklift Operatörü', ARRAY['EMPLOYEE'], 'DEP', 'STAFF'),
       ('personel.dep2', 'Gamze Altun', 'Depo Personeli', ARRAY['EMPLOYEE'], 'DEP', 'STAFF'),
       ('personel.cev1', 'Sinan Karaca', 'Çevre Teknisyeni', ARRAY['EMPLOYEE'], 'CEV', 'STAFF'),
       ('personel.cev2', 'Hatice Oral', 'Temizlik Personeli', ARRAY['EMPLOYEE'], 'CEV', 'STAFF'),
       ('calisan01', 'Ahmet Yılmaz', 'Laboratuvar Teknisyeni', ARRAY['EMPLOYEE'], NULL, NULL),
       ('calisan02', 'Büşra Aslan', 'Kalite Kontrol Teknisyeni', ARRAY['EMPLOYEE'], NULL, NULL),
       ('calisan03', 'Mustafa Çınar', 'Atölye Teknisyeni', ARRAY['EMPLOYEE'], NULL, NULL),
       ('calisan04', 'Merve Kaplan', 'Ar-Ge Mühendisi (Teknopark)', ARRAY['EMPLOYEE'], NULL, NULL),
       ('calisan05', 'İbrahim Güler', 'Bina Sorumlusu', ARRAY['EMPLOYEE'], NULL, NULL),
       ('calisan06', 'Esra Koçak', 'Planlama Uzmanı', ARRAY['EMPLOYEE'], NULL, NULL),
       ('calisan07', 'Osman Bayram', 'Yemekhane Görevlisi', ARRAY['EMPLOYEE'], NULL, NULL),
       ('calisan08', 'Ceren Duman', 'Satın Alma Uzmanı', ARRAY['EMPLOYEE'], NULL, NULL);

INSERT INTO app_user (employee_no, full_name, email, job_title, password_hash, kvkk_consent_at)
SELECT employee_no, full_name, employee_no || '@ornek-fabrika.test', job_title, '!', now()
FROM demo_people
ON CONFLICT (employee_no) DO NOTHING;

INSERT INTO user_role (user_id, role_id)
SELECT u.id, r.id
FROM demo_people p
JOIN app_user u ON u.employee_no = p.employee_no
CROSS JOIN LATERAL unnest(p.roles) AS granted (role_code)
JOIN role r ON r.code = granted.role_code
ON CONFLICT DO NOTHING;

INSERT INTO unit_member (unit_id, user_id, member_role, title)
SELECT un.id, u.id, p.member_role, p.job_title
FROM demo_people p
JOIN app_user u ON u.employee_no = p.employee_no
JOIN unit un ON un.code = p.unit
ON CONFLICT DO NOTHING;

-- Hazard reports ---------------------------------------------------------------------------
-- Report n (1 oldest, 150 newest) is about 14 hours after report n - 1. The newest six wait for
-- review, a few are under review or rejected, the rest became work orders.

ALTER TABLE demo_category ADD COLUMN places text[];

UPDATE demo_category c
SET places = p.places
FROM (VALUES ('ELK-KBL', ARRAY['MML-PRS', 'EEM-PNO', 'MML-KYN', 'YMK', 'HST-KMP']),
             ('ELK-AYD', ARRAY['KTP', 'EGT', 'MDR', 'AMF', 'TOM']),
             ('MEK-KRY', ARRAY['MML-PRS', 'MML-KYN', 'TKP-ATL']),
             ('MEK-SZN', ARRAY['MML-PRS', 'HST-KMP', 'TKP-ATL']),
             ('OTM-SNS', ARRAY['TKP-ATL', 'MML-PRS', 'EEM']),
             ('BT-AG', ARRAY['TKP', 'BIM', 'KTP']),
             ('TES-KRK', ARRAY['FEN', 'YMK', 'IIB', 'AMF', 'SPR']),
             ('YNG-EKP', ARRAY['MML-KYN', 'KTP', 'TKP-ATL', 'YMK', 'HST']),
             ('YRD-BSN', ARRAY['HST-KZN', 'HST-KMP']),
             ('DEP-IST', ARRAY['YMK-DPO', 'TOM']),
             ('CEV-KMY', ARRAY['TKP-ATL', 'GDL', 'YMK-DPO'])) AS p (code, places)
WHERE c.code = p.code;

CREATE TEMPORARY TABLE demo_report ON COMMIT DROP AS
WITH draws AS (
    SELECT n, random() AS r_cat, random() AS r_place, random() AS r_text, random() AS r_eq,
           random() AS r_rep, random() AS r_x, random() AS r_y, random() AS r_type,
           random() AS r_src,
           now() - make_interval(mins => (150 - n) * 864 + floor(random() * 600)::int)
               AS created_at
    FROM generate_series(1, 150) AS n),
     picked AS (
    SELECT d.*, c.code AS category_code,
           c.description[1 + floor(d.r_text * cardinality(c.description))::int] AS description,
           c.places[1 + floor(d.r_place * cardinality(c.places))::int] AS place
    FROM draws d
    JOIN (SELECT demo_category.*, row_number() OVER (ORDER BY code) - 1 AS ordinal
          FROM demo_category) c ON c.ordinal = floor(d.r_cat * 11))
SELECT uuidv7() AS id, p.n, p.created_at, p.description,
       (ARRAY['UNSAFE_CONDITION', 'UNSAFE_CONDITION', 'UNSAFE_ACT', 'NEAR_MISS', 'FAULT'])
           [1 + floor(p.r_type * 5)::int] AS type,
       (ARRAY['WEB', 'IOS', 'ANDROID', 'ANDROID'])[1 + floor(p.r_src * 4)::int] AS source,
       cat.id AS category_id, l.id AS location_id, l.site_id,
       -- A point inside the outline of the building (the room's own one, should it get one).
       ST_SetSRID(ST_GeometryN(ST_GeneratePoints(coalesce(l.area, parent.area), 1,
                                                 1 + floor(p.r_x * 30000)::int
                                                   + floor(p.r_y * 30000)::int * 30000), 1),
                  4326) AS position,
       CASE WHEN p.r_eq < 0.5 THEN (SELECT e.id FROM equipment e
                                    WHERE e.location_id = l.id
                                    ORDER BY md5(e.code || p.n) LIMIT 1) END AS equipment_id,
       (SELECT u.id FROM app_user u
        WHERE u.employee_no = CASE
            WHEN p.r_rep < 0.6 THEN 'calisan0' || (1 + floor(p.r_rep / 0.6 * 8))::int
            ELSE (SELECT dp.employee_no FROM demo_people dp
                  ORDER BY md5(dp.employee_no || p.n) LIMIT 1) END) AS reporter_id,
       (SELECT u.id FROM app_user u
        WHERE u.employee_no = 'isg' || (1 + p.n % 3)) AS specialist_id,
       CASE WHEN p.n >= 145 THEN 'SUBMITTED'
            WHEN p.n >= 120 AND p.n % 9 = 4 THEN 'UNDER_REVIEW'
            WHEN p.n % 11 = 5 THEN 'REJECTED'
            ELSE 'CONVERTED' END AS plan,
       p.created_at + make_interval(mins => 15 + (p.n % 4) * 10) AS reviewed_at
FROM picked p
JOIN category cat ON cat.code = p.category_code
JOIN location l ON l.code = p.place
LEFT JOIN location parent ON parent.id = l.parent_id
JOIN site s ON s.id = l.site_id AND s.code = 'DEMO';

-- Work orders: due dates from the SLA policy, state from the age of the work, times that keep
-- their order and never lie in the future.

CREATE TEMPORARY TABLE demo_work ON COMMIT DROP AS
WITH base AS (
    SELECT r.id AS report_id, r.n, r.specialist_id, r.reviewed_at, cat.code AS category_code,
           u.id AS unit_id, r.category_id, r.location_id, r.equipment_id,
           r.reviewed_at + make_interval(mins => 10 + floor(random() * 120)::int) AS created_at,
           CASE WHEN random() < 0.12 AND cat.default_priority <> 'P1'
                    THEN 'P' || (CAST(substr(cat.default_priority, 2) AS int) - 1)
                ELSE cat.default_priority END AS priority,
           random() AS r_state, random() AS r1, random() AS r2, random() AS r3,
           random() AS r_hold, random() AS r_staff
    FROM demo_report r
    JOIN category cat ON cat.id = r.category_id
    JOIN unit u ON u.id = cat.default_unit_id
    WHERE r.plan = 'CONVERTED'),
     timed AS (
    SELECT b.*, sp.id AS sla_policy_id, sp.response_minutes AS resp,
           sp.resolution_minutes AS res,
           EXTRACT(EPOCH FROM now() - b.created_at) / 60 - 5 AS elapsed,
           CASE
               WHEN b.created_at < now() - interval '20 days' THEN
                   CASE WHEN b.r_state < 0.86 THEN 'CLOSED' WHEN b.r_state < 0.92 THEN 'CANCELLED'
                        WHEN b.r_state < 0.96 THEN 'ON_HOLD' ELSE 'IN_PROGRESS' END
               WHEN b.created_at < now() - interval '7 days' THEN
                   CASE WHEN b.r_state < 0.55 THEN 'CLOSED' WHEN b.r_state < 0.70 THEN 'RESOLVED'
                        WHEN b.r_state < 0.82 THEN 'IN_PROGRESS'
                        WHEN b.r_state < 0.90 THEN 'ON_HOLD' ELSE 'ASSIGNED' END
               -- The last week's work takes the live states in turn, so every one of them shows
               -- on the map and the boards whatever the random draws were.
               ELSE (ARRAY['OPEN', 'ASSIGNED', 'IN_PROGRESS', 'ON_HOLD', 'RESOLVED'])[1 + b.n % 5]
           END AS status
    FROM base b
    JOIN sla_policy sp ON sp.priority = b.priority),
     offsets AS (
    SELECT t.*,
           5 + t.r1 * LEAST(t.resp * 0.3, 120) AS o_assign,
           GREATEST(t.resp * (0.25 + 1.1 * t.r2), 5 + t.r1 * LEAST(t.resp * 0.3, 120) + 5)
               AS o_start
    FROM timed t),
     planned AS (
    SELECT o.*,
           o.o_start + (o.res - o.resp) * (0.1 + 1.05 * o.r3) + 30 AS o_resolve,
           o.o_assign + 30 + o.r2 * 2000 AS o_cancel
    FROM offsets o),
     scaled AS (
    SELECT p.*,
           p.o_resolve + 60 + p.r1 * 1440 AS o_close,
           p.o_start + (p.o_resolve - p.o_start) * 0.3 AS o_hold
    FROM planned p),
     fitted AS (
    SELECT s.*,
           LEAST(1.0, s.elapsed / GREATEST(1.0, CASE s.status
               WHEN 'ASSIGNED' THEN s.o_assign
               WHEN 'IN_PROGRESS' THEN s.o_start
               WHEN 'ON_HOLD' THEN s.o_hold
               WHEN 'RESOLVED' THEN s.o_resolve
               WHEN 'CLOSED' THEN s.o_close
               WHEN 'CANCELLED' THEN s.o_cancel
               ELSE 1 END)) AS f
    FROM scaled s)
SELECT uuidv7() AS id, f.report_id, f.n, f.specialist_id, f.category_code, f.unit_id,
       f.category_id, f.location_id, f.equipment_id, f.priority, f.status, f.sla_policy_id,
       f.created_at,
       f.created_at + make_interval(mins => f.resp) AS response_due_at,
       f.created_at + make_interval(mins => f.res) AS resolution_due_at,
       CASE WHEN f.status <> 'OPEN'
                THEN f.created_at + make_interval(secs => f.o_assign * f.f * 60) END
           AS assigned_at,
       CASE WHEN f.status IN ('IN_PROGRESS', 'ON_HOLD', 'RESOLVED', 'CLOSED')
                THEN f.created_at + make_interval(secs => f.o_start * f.f * 60) END AS started_at,
       CASE WHEN f.status = 'ON_HOLD'
                THEN f.created_at + make_interval(secs => f.o_hold * f.f * 60) END AS hold_at,
       CASE WHEN f.status IN ('RESOLVED', 'CLOSED')
                THEN f.created_at + make_interval(secs => f.o_resolve * f.f * 60) END
           AS resolved_at,
       CASE WHEN f.status = 'CLOSED'
                THEN f.created_at + make_interval(secs => f.o_close * f.f * 60) END AS closed_at,
       CASE WHEN f.status = 'CANCELLED'
                THEN f.created_at + make_interval(secs => f.o_cancel * f.f * 60) END
           AS cancelled_at,
       f.status = 'CLOSED' AND f.r_hold < 0.2 AS had_hold,
       f.created_at + make_interval(secs => (f.o_start + (f.o_resolve - f.o_start) * 0.2) * f.f * 60)
           AS past_hold_start,
       f.created_at + make_interval(secs => (f.o_start + (f.o_resolve - f.o_start) * 0.6) * f.f * 60)
           AS past_hold_end,
       (ARRAY['MATERIAL', 'APPROVAL', 'CONTRACTOR', 'PRODUCTION_STOP'])
           [1 + floor(f.r_hold * 4)::int] AS hold_reason,
       (SELECT m.user_id FROM unit_member m
        WHERE m.unit_id = f.unit_id AND m.member_role = 'MANAGER'
        ORDER BY m.user_id LIMIT 1) AS manager_id,
       (SELECT m.user_id FROM unit_member m
        WHERE m.unit_id = f.unit_id AND m.member_role = 'STAFF'
        ORDER BY md5(CAST(m.user_id AS text) || f.n) LIMIT 1) AS assignee_id
FROM fitted f;

ALTER TABLE demo_work ADD COLUMN wo_no varchar(20);
ALTER TABLE demo_report ADD COLUMN report_no varchar(20);

UPDATE demo_report r
SET report_no = numbered.report_no
FROM (SELECT d.id, 'BLD-' || d.year || '-' || lpad(CAST(coalesce(c.last_value, 0)
              + row_number() OVER (PARTITION BY d.year ORDER BY d.created_at) AS text), 6, '0')
              AS report_no
      FROM (SELECT id, created_at,
                   CAST(EXTRACT(YEAR FROM created_at AT TIME ZONE 'Europe/Istanbul') AS int)
                       AS year
            FROM demo_report) d
      LEFT JOIN document_counter c ON c.kind = 'BLD' AND c.year = d.year) numbered
WHERE numbered.id = r.id;

UPDATE demo_work w
SET wo_no = numbered.wo_no
FROM (SELECT d.id, 'IE-' || d.year || '-' || lpad(CAST(coalesce(c.last_value, 0)
              + row_number() OVER (PARTITION BY d.year ORDER BY d.created_at) AS text), 6, '0')
              AS wo_no
      FROM (SELECT id, created_at,
                   CAST(EXTRACT(YEAR FROM created_at AT TIME ZONE 'Europe/Istanbul') AS int)
                       AS year
            FROM demo_work) d
      LEFT JOIN document_counter c ON c.kind = 'IE' AND c.year = d.year) numbered
WHERE numbered.id = w.id;

INSERT INTO document_counter (kind, year, last_value)
SELECT kind, CAST(split_part(no, '-', 2) AS smallint), max(CAST(split_part(no, '-', 3) AS int))
FROM (SELECT 'BLD' AS kind, report_no AS no FROM demo_report
      UNION ALL
      SELECT 'IE', wo_no FROM demo_work) numbers
GROUP BY 1, 2
ON CONFLICT (kind, year) DO UPDATE SET last_value = GREATEST(document_counter.last_value,
                                                             excluded.last_value);

INSERT INTO hazard_report (id, report_no, type, status, description, category_id, equipment_id,
                           site_id, location_id, position, reporter_id, source,
                           client_request_id, reviewed_by, reviewed_at, rejection_reason,
                           created_at, created_by, updated_at, updated_by)
SELECT r.id, r.report_no, r.type,
       CASE r.plan
           WHEN 'CONVERTED' THEN CASE w.status WHEN 'CLOSED' THEN 'CLOSED'
                                               WHEN 'CANCELLED' THEN 'UNDER_REVIEW'
                                               ELSE 'CONVERTED' END
           ELSE r.plan END,
       r.description, r.category_id, r.equipment_id, r.site_id, r.location_id, r.position,
       r.reporter_id, r.source, gen_random_uuid(),
       CASE WHEN r.plan <> 'SUBMITTED' THEN r.specialist_id END,
       CASE WHEN r.plan <> 'SUBMITTED' THEN r.reviewed_at END,
       CASE WHEN r.plan = 'REJECTED'
                THEN 'İSG kapsamında değil; ilgili birime yönlendirildi.' END,
       r.created_at, r.reporter_id, coalesce(w.closed_at, w.cancelled_at, r.created_at),
       r.reporter_id
FROM demo_report r
LEFT JOIN demo_work w ON w.report_id = r.id;

INSERT INTO work_order (id, wo_no, title, description, status, priority, unit_id, assignee_id,
                        category_id, location_id, equipment_id, sla_policy_id, response_due_at,
                        resolution_due_at, interim_measure, resolution_note, started_at,
                        resolved_at, closed_at, closed_by, created_at, created_by, updated_at,
                        updated_by)
SELECT w.id, w.wo_no, left(c.name || ': ' || r.description, 150), r.description, w.status,
       w.priority, w.unit_id,
       CASE WHEN w.status <> 'OPEN' THEN w.assignee_id END,
       w.category_id, w.location_id, w.equipment_id, w.sla_policy_id, w.response_due_at,
       w.resolution_due_at,
       CASE WHEN w.priority = 'P1' THEN 'Alan şeritle kapatıldı, enerji kesildi ve uyarı levhası asıldı.' END,
       CASE WHEN w.status IN ('RESOLVED', 'CLOSED') THEN c.resolution END,
       w.started_at, w.resolved_at, w.closed_at,
       CASE WHEN w.status = 'CLOSED' THEN w.specialist_id END,
       w.created_at, w.specialist_id,
       coalesce(w.closed_at, w.cancelled_at, w.resolved_at, w.hold_at, w.started_at,
                w.assigned_at, w.created_at),
       w.specialist_id
FROM demo_work w
JOIN demo_report r ON r.id = w.report_id
JOIN demo_category c ON c.code = w.category_code;

INSERT INTO work_order_report (work_order_id, report_id, link_type, linked_by, linked_at,
                               unlinked_at)
SELECT id, report_id, 'ORIGIN', specialist_id, created_at, cancelled_at
FROM demo_work;

INSERT INTO work_order_assignment (work_order_id, unit_id, assignee_id, assigned_by,
                                   assigned_at, ended_at, end_reason)
SELECT id, unit_id, assignee_id, manager_id, assigned_at,
       coalesce(closed_at, cancelled_at),
       CASE WHEN closed_at IS NOT NULL THEN 'CLOSED'
            WHEN cancelled_at IS NOT NULL THEN 'CANCELLED: Mükerrer iş, başka iş emriyle giderildi.'
       END
FROM demo_work
WHERE status <> 'OPEN';

INSERT INTO work_order_hold (work_order_id, reason, started_at, ended_at, created_by)
SELECT id, hold_reason, hold_at, NULL, assignee_id FROM demo_work WHERE status = 'ON_HOLD'
UNION ALL
SELECT id, hold_reason, past_hold_start, past_hold_end, assignee_id FROM demo_work WHERE had_hold;

-- Timelines --------------------------------------------------------------------------------

INSERT INTO timeline_event (report_id, actor_id, event_type, from_status, to_status, payload,
                            occurred_at)
SELECT id, reporter_id, 'REPORT_SUBMIT', NULL, 'SUBMITTED',
       jsonb_build_object('type', type, 'source', source, 'attachments', '0'), created_at
FROM demo_report
UNION ALL
SELECT id, specialist_id, 'REPORT_REVIEW', 'SUBMITTED', 'UNDER_REVIEW', '{}', reviewed_at
FROM demo_report WHERE plan <> 'SUBMITTED'
UNION ALL
SELECT id, specialist_id, 'REPORT_REJECT', 'UNDER_REVIEW', 'REJECTED',
       jsonb_build_object('reason', 'İSG kapsamında değil; ilgili birime yönlendirildi.'),
       reviewed_at + interval '5 minutes'
FROM demo_report WHERE plan = 'REJECTED'
UNION ALL
SELECT r.id, w.specialist_id, 'REPORT_CONVERT', 'UNDER_REVIEW', 'CONVERTED',
       jsonb_build_object('workOrderId', w.id, 'woNo', w.wo_no), w.created_at
FROM demo_report r JOIN demo_work w ON w.report_id = r.id
UNION ALL
SELECT r.id, w.specialist_id, 'REPORT_CLOSE', 'CONVERTED', 'CLOSED',
       jsonb_build_object('workOrderId', w.id, 'woNo', w.wo_no), w.closed_at
FROM demo_report r JOIN demo_work w ON w.report_id = r.id WHERE w.status = 'CLOSED'
UNION ALL
SELECT r.id, w.specialist_id, 'REPORT_RETURN_TO_REVIEW', 'CONVERTED', 'UNDER_REVIEW',
       jsonb_build_object('workOrderId', w.id, 'woNo', w.wo_no,
                          'reason', 'Mükerrer iş, başka iş emriyle giderildi.'), w.cancelled_at
FROM demo_report r JOIN demo_work w ON w.report_id = r.id WHERE w.status = 'CANCELLED';

INSERT INTO timeline_event (work_order_id, actor_id, event_type, from_status, to_status,
                            payload, occurred_at)
SELECT id, specialist_id, 'WORK_ORDER_CREATE', NULL, 'OPEN',
       jsonb_build_object('reportId', report_id, 'unitId', unit_id, 'priority', priority,
                          'responseDueAt', response_due_at, 'resolutionDueAt', resolution_due_at),
       created_at
FROM demo_work
UNION ALL
SELECT id, manager_id, 'WORK_ORDER_ASSIGN', 'OPEN', 'ASSIGNED',
       jsonb_build_object('assigneeId', assignee_id, 'reassigned', 'false'), assigned_at
FROM demo_work WHERE status <> 'OPEN'
UNION ALL
SELECT id, assignee_id, 'WORK_ORDER_START', 'ASSIGNED', 'IN_PROGRESS', '{}', started_at
FROM demo_work WHERE started_at IS NOT NULL
UNION ALL
SELECT id, assignee_id, 'WORK_ORDER_HOLD', 'IN_PROGRESS', 'ON_HOLD',
       jsonb_build_object('holdReason', hold_reason), coalesce(hold_at, past_hold_start)
FROM demo_work WHERE status = 'ON_HOLD' OR had_hold
UNION ALL
SELECT id, assignee_id, 'WORK_ORDER_RESUME', 'ON_HOLD', 'IN_PROGRESS', '{}', past_hold_end
FROM demo_work WHERE had_hold
UNION ALL
SELECT w.id, w.assignee_id, 'WORK_ORDER_RESOLVE', 'IN_PROGRESS', 'RESOLVED',
       jsonb_build_object('resolutionNote', c.resolution, 'evidencePhotos', '0'), w.resolved_at
FROM demo_work w JOIN demo_category c ON c.code = w.category_code
WHERE w.resolved_at IS NOT NULL
UNION ALL
SELECT id, specialist_id, 'WORK_ORDER_VERIFY', 'RESOLVED', 'CLOSED', '{}', closed_at
FROM demo_work WHERE status = 'CLOSED'
UNION ALL
SELECT id, specialist_id, 'WORK_ORDER_CANCEL', 'ASSIGNED', 'CANCELLED',
       jsonb_build_object('reason', 'Mükerrer iş, başka iş emriyle giderildi.'), cancelled_at
FROM demo_work WHERE status = 'CANCELLED';
