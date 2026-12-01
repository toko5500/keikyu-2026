(function(){
  "use strict";
  // 京急電鉄 路線・駅マスター定義（2026年度ODPT対応大枠）
  const LINES = {
    main: {
      id: "main",
      name: "本線",
      shortName: "本線",
      color: "#E6002D",
      odptId: "odpt.Railway:Keikyu.Main",
      upLabel: "↑ 上り（品川・泉岳寺方面）",
      downLabel: "↓ 下り（横浜・浦賀方面）",
      stations: [
        { slug: "Sengakuji", name: "泉岳寺", note: "都営浅草線直通", jct: { line: "asakusa", label: "浅草線直通", color: "#E85298" } },
        { slug: "Shinagawa", name: "品川", note: "1-3番線" },
        { slug: "Kitashinagawa", name: "北品川" },
        { slug: "Shimbamba", name: "新馬場" },
        { slug: "AomonoYokocho", name: "青物横丁" },
        { slug: "Samezu", name: "鮫洲" },
        { slug: "Tachiaigawa", name: "立会川" },
        { slug: "Omorikaigan", name: "大森海岸" },
        { slug: "Heiwajima", name: "平和島", note: "待避駅" },
        { slug: "Omorimachi", name: "大森町" },
        { slug: "Umeyashiki", name: "梅屋敷" },
        { slug: "KeikyuKamata", name: "京急蒲田", note: "空港線分岐", jct: { line: "airport", label: "空港線分岐 →", color: "#0EA5E9" } },
        { slug: "Zoshiki", name: "雑色" },
        { slug: "Rokugodote", name: "六郷土手" },
        { slug: "KeikyuKawasaki", name: "京急川崎", note: "大師線分岐", jct: { line: "daishi", label: "大師線分岐 →", color: "#22C55E" } },
        { slug: "Hatchonawate", name: "八丁畷" },
        { slug: "TsurumiIchiba", name: "鶴見市場" },
        { slug: "KeikyuTsurumi", name: "京急鶴見" },
        { slug: "KagetsuSojiji", name: "花月総持寺" },
        { slug: "Namamugi", name: "生麦" },
        { slug: "KeikyuShinkoyasu", name: "京急新子安" },
        { slug: "Koyasu", name: "子安" },
        { slug: "KanagawaShimmachi", name: "神奈川新町", note: "車両基地・待避" },
        { slug: "KeikyuHigashiKanagawa", name: "京急東神奈川" },
        { slug: "Kanagawa", name: "神奈川" },
        { slug: "Yokohama", name: "横浜" },
        { slug: "Tobe", name: "戸部" },
        { slug: "Hinodecho", name: "日ノ出町" },
        { slug: "Koganecho", name: "黄金町" },
        { slug: "Minamiota", name: "南太田" },
        { slug: "Idogaya", name: "井土ヶ谷" },
        { slug: "Gumyoji", name: "弘明寺" },
        { slug: "Kamiooka", name: "上大岡", note: "緩急接続" },
        { slug: "Byobugaura", name: "屏風浦" },
        { slug: "Sugita", name: "杉田" },
        { slug: "KeikyuTomioka", name: "京急富岡" },
        { slug: "Nokendai", name: "能見台" },
        { slug: "KanazawaBunko", name: "金沢文庫", note: "車庫・増解結" },
        { slug: "KanazawaHakkei", name: "金沢八景", note: "逗子線分岐", jct: { line: "zushi", label: "逗子線分岐 →", color: "#F59E0B" } },
        { slug: "Oppama", name: "追浜" },
        { slug: "KeikyuTaura", name: "京急田浦" },
        { slug: "Anjinzuka", name: "安針塚" },
        { slug: "Hemi", name: "逸見" },
        { slug: "Shioiri", name: "汐入" },
        { slug: "YokosukaChuo", name: "横須賀中央" },
        { slug: "Kenritsudaigaku", name: "県立大学" },
        { slug: "Horinouchi", name: "堀ノ内", note: "久里浜線分岐", jct: { line: "kurihama", label: "久里浜線分岐 →", color: "#A855F7" } },
        { slug: "KeikyuOtsu", name: "京急大津" },
        { slug: "Maborikaigan", name: "馬堀海岸" },
        { slug: "Uraga", name: "浦賀", note: "終点" }
      ]
    },
    airport: {
      id: "airport",
      name: "空港線",
      shortName: "空港線",
      color: "#0EA5E9",
      odptId: "odpt.Railway:Keikyu.Airport",
      upLabel: "↑ 京急蒲田・品川・横浜方面",
      downLabel: "↓ 羽田空港方面",
      stations: [
        { slug: "KeikyuKamata", name: "京急蒲田", note: "本線接続", jct: { line: "main", label: "← 本線接続", color: "#E6002D" } },
        { slug: "Kojiya", name: "糀谷" },
        { slug: "Otorii", name: "大鳥居" },
        { slug: "AnamoriInari", name: "穴守稲荷" },
        { slug: "Tenkubashi", name: "天空橋" },
        { slug: "HanedaAirportTerminal3", name: "羽田空港第3T" },
        { slug: "HanedaAirportTerminal1and2", name: "羽田空港第1・2T", note: "終点" }
      ]
    },
    daishi: {
      id: "daishi",
      name: "大師線",
      shortName: "大師線",
      color: "#22C55E",
      odptId: "odpt.Railway:Keikyu.Daishi",
      upLabel: "↑ 京急川崎方面",
      downLabel: "↓ 小島新田方面",
      stations: [
        { slug: "KeikyuKawasaki", name: "京急川崎", note: "1・2・3番線", platforms: ["1番線", "2番線", "3番線"] },
        { slug: "Minatocho", name: "港町" },
        { slug: "Suzukicho", name: "鈴木町" },
        { slug: "KawasakiDaishi", name: "川崎大師" },
        { slug: "Higashimonzen", name: "東門前" },
        { slug: "Daishibashi", name: "大師橋" },
        { slug: "Kojimashinden", name: "小島新田", note: "1・2番線 終点", platforms: ["1番線", "2番線"] }
      ]
    },
    zushi: {
      id: "zushi",
      name: "逗子線",
      shortName: "逗子線",
      color: "#F59E0B",
      odptId: "odpt.Railway:Keikyu.Zushi",
      upLabel: "↑ 金沢八景・横浜方面",
      downLabel: "↓ 逗子・葉山方面",
      stations: [
        { slug: "KanazawaHakkei", name: "金沢八景", note: "本線接続", jct: { line: "main", label: "← 本線接続", color: "#E6002D" } },
        { slug: "Mutsuura", name: "六浦" },
        { slug: "Jimmuji", name: "神武寺" },
        { slug: "ZushiHayama", name: "逗子・葉山", note: "終点" }
      ]
    },
    kurihama: {
      id: "kurihama",
      name: "久里浜線",
      shortName: "久里浜線",
      color: "#A855F7",
      odptId: "odpt.Railway:Keikyu.Kurihama",
      upLabel: "↑ 堀ノ内・横浜・品川方面",
      downLabel: "↓ 京急久里浜・三崎口方面",
      stations: [
        { slug: "Horinouchi", name: "堀ノ内", note: "本線接続", jct: { line: "main", label: "← 本線接続", color: "#E6002D" } },
        { slug: "ShinOtsu", name: "新大津" },
        { slug: "KitaKurihama", name: "北久里浜" },
        { slug: "KeikyuKurihama", name: "京急久里浜", note: "折返・車庫" },
        { slug: "YRPNobi", name: "YRP野比" },
        { slug: "KeikyuNagasawa", name: "京急長沢" },
        { slug: "Tsukuihama", name: "津久井浜" },
        { slug: "Miurakaigan", name: "三浦海岸" },
        { slug: "Misakiguchi", name: "三崎口", note: "終点" }
      ]
    }
  };

  // 申請許可前・動作確認用のダミー列車データ（ODPT v4互換フィールド構造）
  const MOCK_TRAINS = [
    {
      "odpt:railway": "odpt.Railway:Keikyu.Main",
      "odpt:trainNumber": "1104A",
      "odpt:trainType": "odpt.TrainType:Keikyu.RapidLimitedExpress",
      "odpt:railDirection": "odpt.RailDirection:Outbound",
      "odpt:fromStation": "odpt.Station:Keikyu.Main.Shinagawa",
      "odpt:toStation": "odpt.Station:Keikyu.Main.AomonoYokocho",
      "odpt:destinationStation": ["odpt.Station:Keikyu.Kurihama.Misakiguchi"],
      "odpt:trainOwner": "odpt.TrainOwner:Keikyu",
      "odpt:delay": 0
    },
    {
      "odpt:railway": "odpt.Railway:Keikyu.Main",
      "odpt:trainNumber": "1151H",
      "odpt:trainType": "odpt.TrainType:Keikyu.LimitedExpress",
      "odpt:railDirection": "odpt.RailDirection:Inbound",
      "odpt:fromStation": "odpt.Station:Keikyu.Main.KeikyuKamata",
      "odpt:toStation": null,
      "odpt:destinationStation": ["odpt.Station:Keisei.Oshiage.Aoto"],
      "odpt:trainOwner": "odpt.TrainOwner:Keikyu",
      "odpt:delay": 120
    },
    {
      "odpt:railway": "odpt.Railway:Keikyu.Main",
      "odpt:trainNumber": "1123T",
      "odpt:trainType": "odpt.TrainType:Keikyu.Express",
      "odpt:railDirection": "odpt.RailDirection:Inbound",
      "odpt:fromStation": "odpt.Station:Keikyu.Main.Yokohama",
      "odpt:toStation": "odpt.Station:Keikyu.Main.Kanagawa",
      "odpt:destinationStation": ["odpt.Station:Keikyu.Airport.HanedaAirportTerminal1and2"],
      "odpt:trainOwner": "odpt.TrainOwner:Toei",
      "odpt:delay": 0
    },
    {
      "odpt:railway": "odpt.Railway:Keikyu.Main",
      "odpt:trainNumber": "1118B",
      "odpt:trainType": "odpt.TrainType:Keikyu.RapidLimitedExpress",
      "odpt:railDirection": "odpt.RailDirection:Outbound",
      "odpt:fromStation": "odpt.Station:Keikyu.Main.Kamiooka",
      "odpt:toStation": null,
      "odpt:destinationStation": ["odpt.Station:Keikyu.Main.Uraga"],
      "odpt:trainOwner": "odpt.TrainOwner:Keikyu",
      "odpt:delay": 0
    },
    {
      "odpt:railway": "odpt.Railway:Keikyu.Airport",
      "odpt:trainNumber": "1160K",
      "odpt:trainType": "odpt.TrainType:Keikyu.AirportRapidLimitedExpress",
      "odpt:railDirection": "odpt.RailDirection:Outbound",
      "odpt:fromStation": "odpt.Station:Keikyu.Airport.Tenkubashi",
      "odpt:toStation": "odpt.Station:Keikyu.Airport.HanedaAirportTerminal3",
      "odpt:destinationStation": ["odpt.Station:Keikyu.Airport.HanedaAirportTerminal1and2"],
      "odpt:trainOwner": "odpt.TrainOwner:Keisei",
      "odpt:delay": 0
    },
    {
      "odpt:railway": "odpt.Railway:Keikyu.Daishi",
      "odpt:trainNumber": "1181",
      "odpt:trainType": "odpt.TrainType:Keikyu.Local",
      "odpt:railDirection": "odpt.RailDirection:Inbound",
      "odpt:fromStation": "odpt.Station:Keikyu.Daishi.KawasakiDaishi",
      "odpt:toStation": null,
      "odpt:destinationStation": ["odpt.Station:Keikyu.Main.KeikyuKawasaki"],
      "odpt:trainOwner": "odpt.TrainOwner:Keikyu",
      "odpt:delay": 0
    },
    {
      "odpt:railway": "odpt.Railway:Keikyu.Zushi",
      "odpt:trainNumber": "1140D",
      "odpt:trainType": "odpt.TrainType:Keikyu.Express",
      "odpt:railDirection": "odpt.RailDirection:Outbound",
      "odpt:fromStation": "odpt.Station:Keikyu.Zushi.Jimmuji",
      "odpt:toStation": "odpt.Station:Keikyu.Zushi.ZushiHayama",
      "odpt:destinationStation": ["odpt.Station:Keikyu.Zushi.ZushiHayama"],
      "odpt:trainOwner": "odpt.TrainOwner:Keikyu",
      "odpt:delay": 0
    },
    {
      "odpt:railway": "odpt.Railway:Keikyu.Kurihama",
      "odpt:trainNumber": "1102A",
      "odpt:trainType": "odpt.TrainType:Keikyu.RapidLimitedExpress",
      "odpt:railDirection": "odpt.RailDirection:Outbound",
      "odpt:fromStation": "odpt.Station:Keikyu.Kurihama.KeikyuKurihama",
      "odpt:toStation": null,
      "odpt:destinationStation": ["odpt.Station:Keikyu.Kurihama.Misakiguchi"],
      "odpt:trainOwner": "odpt.TrainOwner:Keikyu",
      "odpt:delay": 60
    }
  ];

    // 京急川崎駅 番線指定ローカルデータ（別途メモ受領後にここへ反映）
  const DAISHI_KAWASAKI_PLATFORMS = {};

  window.KEIKYU_MASTER = { LINES, MOCK_TRAINS, DAISHI_KAWASAKI_PLATFORMS };
})();

