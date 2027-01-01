// Small pictures of a day: 44 days and 6 answers to "What is coming next?".

const PARTS = [];
const p2 = (f, d) => `<path fill="${f}" d="${d}"/>`;
const c5 = (f, x, y, q) => `<circle fill="${f}" cx="${x}" cy="${y}" r="${q}"/>`;
const e2 = (f, x, y, a, b) => `<ellipse fill="${f}" cx="${x}" cy="${y}" rx="${a}" ry="${b}"/>`;
const l2 = (f, w, d) => `<path fill="none" stroke="${f}" stroke-width="${w}" d="${d}"/>`;
const g2 = (part, s, t) => `<g data-part="${part}"${t ? ` transform="${t}"` : ""}>${s}</g>`;
const r4 = (f, x, y, w, h) => p2(f, `M${x} ${y}h${w}v${h}h${-w}z`);
const dots2 = (f, q, xy) => xy.map(([x, y]) => c5(f, x, y, q)).join("");
// The hour: every picture is a small place at one exact hour. Dark is the same place, later in the evening.
(() => {
  const P = {
    light: {
      desk: {
        wall: "#c7b9ea",
        sun: "#efe4f6",
        top: "#f2c793",
        front: "#cf9565",
        dark: "#35507a",
        screen: "#e6f6f3",
        a: "#f07a5f",
        b: "#7cc4c4",
        shade: "#d9a672",
        card: "#bfe6dc",
        cardlo: "#8fcabf",
        key: "#fbf3e6",
        mug: "#ffd34f",
        muglo: "#e2ab35",
        ch: "#7f73c4",
        chlo: "#7b64a8",
        chhi: "#9a8fd8",
      },
      cafe: {
        wall: "#a9d488",
        sun: "#cfe8ab",
        floor: "#e6c596",
        floorlo: "#cfa673",
        leaf: "#4a9c75",
        leafhi: "#6bb88a",
        leaflo: "#357f66",
        pot: "#e58a63",
        top: "#fff6e6",
        toplo: "#dcc7a4",
        leg: "#35507a",
        lid: "#eef2f8",
        lidlo: "#c3cfde",
        mark: "#a98fd8",
        cup: "#ffd34f",
        cuplo: "#e2ab35",
        wire: "#35507a",
        sock: "#fffdf4",
        lamp: "#35507a",
        bulb: "#fff6cf",
        coffee: "#8a5a45",
        wood: "#e3b27c",
        front: "#7fb06a",
        frontlo: "#6b9c5c",
        steel: "#e9eef2",
        steello: "#b3c2ce",
        c2: "#f07a5f",
        c3: "#ffffff",
      },
      train: {
        sky: "#8fd8de",
        far: "#b4e7e7",
        far2: "#a3dfe2",
        front: "#ffffff",
        side: "#e3eff1",
        glass: "#2d4f74",
        glint: "#5f86a8",
        line: "#f07a5f",
        beam: "#f4efdc",
        under: "#b9c6c2",
        post: "#d8d8c8",
        postlo: "#a5b6b3",
        tree: "#62b391",
        tree2: "#4a9c83",
        lamp: "#ffe27a",
        roof: "#c3d6da",
        wind: "#2d4f74",
      },
      market: {
        sky: "#ffc69c",
        a: "#f6894e",
        b: "#fff3dc",
        o: "#ffa63d",
        ohi: "#ffc569",
        v: "#8fc061",
        vhi: "#b6da85",
        d: "#8a4468",
        box: "#c58a62",
        dial: "#fffaf0",
        body: "#1b7a82",
        pan: "#dfe6ec",
        ink: "#3a1f35",
        leaf: "#a9d27c",
        m: "#ffd34f",
        low: "#ffdcb8",
        bodylo: "#125a66",
        panlo: "#a9b9c9",
        table: "#e39a67",
        tablehi: "#f5bd88",
        ring: "#d8452f",
        shade: "#c98255",
        mhi: "#ffe48c",
      },
      coffee: {
        sky: "#fffbe8",
        table: "#79cdbb",
        edge: "#4fa89c",
        shade: "#56b0a3",
        roof: "#58b3a6",
        rim: "#8ad8c6",
        wall: "#fdefc4",
        wall2: "#f2dca0",
        cup: "#f1faf7",
        in: "#b4d6cf",
        a: "#8c5342",
        s: "#6f3e3c",
        m: "#c78c5c",
        cream: "#f8dcb0",
        ice: "#ffffff",
        icelo: "#c9dcec",
        straw: "#e8664c",
        straw2: "#ffe9dc",
      },
      sea: {
        sky: "#ffcf73",
        low: "#ffe3a0",
        sun: "#fffbe2",
        rock: "#fbeed8",
        rocklo: "#d2c0b6",
        sea: "#37a3a8",
        deep: "#23858f",
        glit: "#ffe9ad",
        hull: "#c8683f",
        hulllo: "#96493a",
        rim: "#f3a765",
        r1: "#f2679a",
        r2: "#fff3c2",
        r3: "#7fcf9f",
        moss: "#7fb27a",
        mosslo: "#5f9a72",
        far2: "#edb77f",
      },
      laundry: {
        sky: "#62b6ee",
        rope: "#f4f9fc",
        shirt: "#ffffff",
        shirtlo: "#cbe0f0",
        t1: "#f58a63",
        t2: "#ffe2b0",
        tlo: "#d96c50",
        s: "#ffd34f",
        slo: "#e2ab35",
        sock: "#a98fd8",
        socklo: "#8a72bd",
        peg: "#2f6f96",
        floor: "#f1e3cb",
        shade: "#cdbfae",
        tank: "#e3edf2",
        tanklo: "#a9c2d0",
        wall: "#b9e0f7",
        wallhi: "#d6eefb",
      },
      fan: {
        wall: "#a6dccb",
        frame: "#f7fffb",
        out: "#ffe9a8",
        cur: "#ffffff",
        curlo: "#cfe3e6",
        floor: "#e3bd8c",
        floorlo: "#c99d6c",
        ring: "#2f6f8f",
        cage: "#eefaf7",
        wire: "#a9d3d6",
        blade: "#5fb2e6",
        bladelo: "#3f92cb",
        hub: "#ffd34f",
        stand: "#f4fbf8",
        standlo: "#b7d4d2",
        chair: "#f0a063",
        chairhi: "#ffc793",
        chairlo: "#cf7d4a",
        seat: "#fff0cf",
        rod: "#2f6f8f",
        blan: "#5aa9bd",
        blanlo: "#3d87a0",
      },
      rain: {
        sky: "#4b7f8e",
        lit: "#ffdf86",
        lit2: "#fff3c8",
        streak: "#bfe3e4",
        y: "#ffcb3d",
        yhi: "#ffe27e",
        ylo: "#e39f2c",
        rod: "#2d4f74",
        refl: "#c9cf9a",
        streak2: "#8fc3c8",
        road: "#5f939e",
        roadhi: "#79aeb4",
        kerb: "#8fbfc4",
        y2: "#f7b93a",
        ylo2: "#efb035",
        drop: "#e3f6f4",
      },
      nothing: {
        wall: "#a5cf8c",
        wallhi: "#c6e3a6",
        walllo: "#84b578",
        floor: "#d6a59f",
        lit: "#e6bcae",
        edge: "#f9e6cf",
        tile: "#c08a86",
        tile2: "#f6ddc6",
        shade: "#ad7e85",
        dog: "#d08a4a",
        doghi: "#ecb06c",
        doglo: "#96583f",
        head: "#f2bd80",
        ink: "#4a3040",
        door: "#4f97a3",
        doorlo: "#3a7d8b",
        frame: "#fff6e2",
        mat: "#6f8fc4",
        mat2: "#f4e6cf",
        collar: "#4f97c4",
        slip: "#9a7fd0",
        slip2: "#d3c8f2",
        sliplo: "#8a6fbe",
      },
      lunch: {
        wall: "#ddb5dd",
        light: "#ecd0e6",
        dark: "#35507a",
        keys: "#7f97b5",
        top: "#e9b98a",
        front: "#c98a63",
        shade: "#b9785a",
        b: "#f07a5f",
        d: "#d65d49",
        u: "#a8433c",
        rim: "#fff6ea",
        metal: "#626da6",
        st: "#8a95c6",
        ring: "#35507a",
        dial: "#fffdf4",
        ink: "#2d4f74",
        hand: "#e0604a",
      },
      table: {
        sky: "#8f79cd",
        low: "#c98ad0",
        glow: "#fff8dc",
        wire: "#63407f",
        top: "#ffe9c6",
        edge: "#d99a70",
        potlo: "#9fb3c4",
        rice: "#ffffff",
        g: "#8cc06a",
        s1: "#f07a5f",
        s1lo: "#d65d49",
        s2: "#4fb2b4",
        steam: "#e3d6f6",
        hedge: "#7f63b0",
        plate: "#eef2fa",
        platelo: "#c9d2e4",
        fish: "#e8904a",
        fishlo: "#c56c38",
        fork: "#7d8fa8",
        broth: "#f28a4a",
        red: "#e8503a",
      },
      stall: {
        g: "#25a287",
        w: "#fff6e6",
        pole: "#5d7390",
        top: "#fafcf8",
        wall: "#fbb7a8",
        rib: "#f19f9d",
        walk: "#fae0c0",
        walklo: "#e9b9a8",
        vg: "#17776b",
        vw: "#eddcc8",
        patch: "#f57f9d",
        patch2: "#ffe1e5",
        stitch: "#b83d63",
        steel: "#e6eef0",
        steello: "#93a9b8",
        ink: "#3c4a66",
        wok: "#3a4967",
        wok2: "#27324d",
        wok3: "#5a6c8a",
        soy: "#b06c35",
        nl: "#f2cb8f",
        leaf: "#5ea845",
        steam: "#fffaf2",
        fire: "#f0583d",
        fire2: "#ffe3a6",
        blue: "#5cb8e8",
      },
      ride: {
        sky: "#ffe58c",
        wall: "#43948c",
        road: "#f7cf6c",
        shade: "#cf9f4c",
        a: "#f07a5f",
        b: "#e2694f",
        d: "#d65d49",
        k: "#2b3a5c",
        k1: "#4d6188",
        k2: "#1e2947",
        s: "#e3ebee",
        s1: "#b3c3cf",
        lens: "#fffbe6",
        y: "#ffd84a",
        y1: "#fff0a6",
        y2: "#efb832",
        v: "#f2813a",
        vs: "#fff6d8",
        cast: "#327c76",
      },
      home: {
        wall: "#a9d59a",
        wallhi: "#c9e8b0",
        low: "#8cc07f",
        floor: "#e3b48b",
        floorlo: "#c08a63",
        frame: "#f4faee",
        glass: "#8ccac8",
        cur: "#d9efe6",
        slip: "#9a7fd0",
        slip2: "#b9a5e4",
        sliplo: "#8a6fbe",
        green: "#7fbf3a",
        green2: "#a5d966",
        greenlo: "#67a42f",
        top: "#fff3dc",
        edge: "#d8b48c",
        leg: "#3d7896",
        tumbler: "#e4f4f2",
        tea: "#f2954e",
        ice: "#ffffff",
      },
      nobody: {
        day: 1,
        sky: "#3a8f83",
        beam: "#6bb287",
        sun: "#a3cf86",
        lawn: "#b9dc7e",
        leaf: "#2a7f7a",
        leaflo: "#1f6a6e",
        glow2: "#8fb8b8",
        h: "#f58a63",
        hin: "#a94a4a",
        w: "#fff3d6",
        rope: "#f3ead0",
        pil: "#8fd6c8",
        pillo: "#5fb3ab",
        cover: "#ffd34f",
        floor: "#dba273",
        floorhi: "#f3cb98",
        dap: "#fbdcae",
        rail: "#2d6f8c",
        slip: "#9f8ad8",
        slip2: "#d9d0f5",
        shade: "#b87f59",
        page: "#ffffff",
      },
    },
    dark: {
      desk: {
        wall: "#4a3c80",
        sun: "#8d5590",
        top: "#b27a58",
        front: "#7d5047",
        dark: "#1c2c50",
        screen: "#ffe9b4",
        a: "#f07a5f",
        b: "#4f9ca6",
        shade: "#8f5f4c",
        card: "#a5d3cb",
        cardlo: "#6fa6a4",
        key: "#d9b79c",
        mug: "#ffdc70",
        muglo: "#c8923a",
        ch: "#6c5fb2",
        chlo: "#4b4188",
        chhi: "#877acb",
      },
      cafe: {
        wall: "#2c5f48",
        sun: "#3f7a52",
        floor: "#8a6247",
        floorlo: "#6b4838",
        leaf: "#2f8165",
        leafhi: "#4a9d78",
        leaflo: "#1f604f",
        pot: "#c06a4c",
        top: "#e9d3b0",
        toplo: "#b0906e",
        leg: "#16294a",
        lid: "#cfdae6",
        lidlo: "#93a6bd",
        mark: "#a58bd6",
        cup: "#ffdc70",
        cuplo: "#c8923a",
        wire: "#122140",
        sock: "#e9dcc0",
        lamp: "#16294a",
        bulb: "#ffe9a6",
        glow: "#5f9a63",
        coffee: "#6e4436",
        wood: "#a5724e",
        front: "#244f3d",
        frontlo: "#1c4032",
        steel: "#b9c7d3",
        steello: "#7f93a8",
        c2: "#e06a52",
        c3: "#efe6d4",
      },
      train: {
        sky: "#125a72",
        far: "#1d6d82",
        far2: "#18647a",
        front: "#dfeaf0",
        side: "#a9c3d2",
        glass: "#ffe08a",
        glint: "#43698a",
        line: "#e66e56",
        beam: "#7b93a0",
        under: "#45606f",
        post: "#5a7583",
        postlo: "#3a5463",
        tree: "#1c6a62",
        tree2: "#14544f",
        lamp: "#fff1b0",
        roof: "#7f9db0",
        wind: "#1b3854",
      },
      market: {
        sky: "#a04f38",
        a: "#e07a45",
        b: "#f1d6b2",
        o: "#f0923c",
        ohi: "#ffbe72",
        v: "#7aa851",
        vhi: "#a8c974",
        d: "#8f3d66",
        box: "#7a4436",
        dial: "#fff3d2",
        body: "#2f8f92",
        pan: "#b9c6d2",
        ink: "#3a1f35",
        leaf: "#8fb866",
        m: "#ffdc70",
        low: "#b9603f",
        bodylo: "#1a5f69",
        panlo: "#8295ab",
        table: "#8a4a38",
        tablehi: "#b06a48",
        ring: "#d8452f",
        shade: "#6b362f",
        mhi: "#ffeaa0",
      },
      coffee: {
        sky: "#f0c873",
        table: "#1f7270",
        edge: "#124f52",
        shade: "#155c5e",
        roof: "#144d4f",
        rim: "#2c7d78",
        wall: "#c98d52",
        wall2: "#ffe7a6",
        cup: "#c9e6de",
        in: "#78aaa4",
        a: "#83503f",
        s: "#5f3636",
        m: "#c08659",
        cream: "#f5dab0",
        ice: "#f6fcf6",
        icelo: "#b0ccd8",
        straw: "#e8664c",
        straw2: "#fbdccb",
      },
      sea: {
        sky: "#8a3b62",
        low: "#d8614f",
        sun: "#ffd98a",
        rock: "#b98a8c",
        rocklo: "#8a5f74",
        sea: "#155f74",
        deep: "#0f4a60",
        glit: "#f59a68",
        hull: "#b45a3a",
        hulllo: "#7c3a35",
        rim: "#ec9a62",
        r1: "#e85f90",
        r2: "#ffe9b0",
        r3: "#74b99c",
        moss: "#4f7d62",
        mosslo: "#3b6656",
        far2: "#a8504f",
      },
      laundry: {
        sky: "#23508e",
        rope: "#9db8d6",
        shirt: "#eaf0f6",
        shirtlo: "#9fb6d2",
        t1: "#e6765a",
        t2: "#f2cf9c",
        tlo: "#b95448",
        s: "#ffdc70",
        slo: "#c8953a",
        sock: "#a58bd6",
        socklo: "#7d66b4",
        peg: "#14365e",
        floor: "#5d6a92",
        shade: "#454f7a",
        tank: "#8fa6c4",
        tanklo: "#5f78a0",
        wall: "#2f609c",
        wallhi: "#4479b5",
      },
      fan: {
        wall: "#22564f",
        frame: "#5f9488",
        out: "#ffdc8f",
        cur: "#e6ece0",
        curlo: "#9fb9b4",
        floor: "#7a5240",
        floorlo: "#593a30",
        ring: "#17405a",
        cage: "#b8d6d0",
        wire: "#7fa9ab",
        blade: "#3f8dc4",
        bladelo: "#2b6c9f",
        hub: "#ffdc70",
        stand: "#c6dcd6",
        standlo: "#86a5a3",
        chair: "#cf7d4f",
        chairhi: "#e8a273",
        chairlo: "#a05a3c",
        seat: "#f0dcb0",
        rod: "#17405a",
        blan: "#4a8fa6",
        blanlo: "#336f88",
      },
      rain: {
        sky: "#1d3f4c",
        lit: "#ffd877",
        lit2: "#fff0bc",
        streak: "#6fa5ab",
        y: "#ffdc70",
        yhi: "#ffeda6",
        ylo: "#c48a3a",
        rod: "#0f2433",
        refl: "#7f8a5f",
        streak2: "#4a7c85",
        road: "#24505c",
        roadhi: "#356a75",
        kerb: "#3f7480",
        y2: "#f5d080",
        ylo2: "#d6a04a",
        drop: "#b9dcdc",
      },
      nothing: {
        wall: "#2f5d3c",
        wallhi: "#39694a",
        walllo: "#254c35",
        floor: "#74505d",
        lit: "#a97561",
        edge: "#c9a08c",
        tile: "#553a50",
        tile2: "#94646a",
        shade: "#4b3048",
        dog: "#c07c45",
        doghi: "#e0a262",
        doglo: "#80483a",
        head: "#e8b076",
        ink: "#2c1e2a",
        door: "#ffd877",
        doorlo: "#ecc683",
        frame: "#c9b49a",
        mat: "#4c6aa6",
        mat2: "#d9c6ae",
        collar: "#6fb0d8",
        slip: "#a58bd6",
        slip2: "#cfc4ee",
        sliplo: "#7a61ac",
      },
      lunch: {
        wall: "#6b3f7c",
        light: "#82508c",
        dark: "#1c2c50",
        keys: "#4f688c",
        top: "#a46a55",
        front: "#74474a",
        shade: "#5c3840",
        b: "#f07a5f",
        d: "#cf5646",
        u: "#7c3138",
        rim: "#fff1e2",
        metal: "#8f99c9",
        st: "#c3caea",
        ring: "#1c2c50",
        dial: "#fff0c8",
        ink: "#1f3a5a",
        hand: "#e0604a",
      },
      table: {
        sky: "#43297a",
        low: "#7a3a86",
        glow: "#fff3c4",
        wire: "#241648",
        top: "#f0cf9f",
        edge: "#a8664e",
        potlo: "#8195b0",
        rice: "#fff7e6",
        g: "#7dac5c",
        s1: "#e06a52",
        s1lo: "#b04840",
        s2: "#3c9a9f",
        steam: "#cdb9e0",
        hedge: "#33205f",
        plate: "#e6d9c8",
        platelo: "#a99a92",
        fish: "#dc8345",
        fishlo: "#ad5b34",
        fork: "#6c7f9c",
        broth: "#e67c42",
        red: "#e0563e",
      },
      stall: {
        g: "#1c7f74",
        w: "#dcb5b2",
        pole: "#a5788c",
        top: "#fff3d9",
        wall: "#813a60",
        rib: "#6a2c52",
        walk: "#7d4058",
        walklo: "#5d3055",
        vg: "#0f4d52",
        vw: "#a5788c",
        patch: "#f07896",
        patch2: "#ffdbdc",
        stitch: "#a83359",
        edge: "#ffe3a2",
        steel: "#c3a9bb",
        steello: "#8b7592",
        ink: "#2a2646",
        wok: "#2c3354",
        wok2: "#1b2040",
        wok3: "#6b6488",
        soy: "#965a34",
        nl: "#f0cb95",
        leaf: "#579c46",
        steam: "#f8d9c4",
        fire: "#f4583c",
        fire2: "#ffe9b4",
        blue: "#58c4ec",
        glow: "#c9655f",
      },
      ride: {
        sky: "#a5651f",
        wall: "#2f6a66",
        road: "#8a5a34",
        shade: "#5b3a24",
        a: "#ec765c",
        b: "#da644c",
        d: "#c65444",
        k: "#14213c",
        k1: "#33507a",
        k2: "#0c162b",
        s: "#c9d9df",
        s1: "#8fa6b8",
        lens: "#fff2c4",
        y: "#ffdb52",
        y1: "#ffee9f",
        y2: "#cb9a45",
        v: "#ec7c3a",
        vs: "#fff3cc",
        cast: "#245451",
      },
      home: {
        wall: "#1f5a4a",
        wallhi: "#2c6d55",
        low: "#184a3d",
        floor: "#855a4c",
        floorlo: "#583630",
        frame: "#5f8f7a",
        glass: "#ffd98a",
        cur: "#fff0c0",
        slip: "#a58bd6",
        slip2: "#c0aee8",
        sliplo: "#7a61ac",
        green: "#8cc44a",
        green2: "#aedb74",
        greenlo: "#6a9e38",
        top: "#f0d6ac",
        edge: "#a4704a",
        leg: "#2a5f80",
        tumbler: "#a9c8c8",
        tea: "#ee9149",
        ice: "#f2faf8",
      },
      nobody: {
        sky: "#122c58",
        moon: "#ffeebc",
        glow: "#2c5580",
        glow2: "#5f8288",
        lamp: "#ffe49c",
        lampcap: "#0b1d3c",
        h: "#ee7d5a",
        hin: "#7f3540",
        w: "#f7dfb8",
        rope: "#8fa6bc",
        pil: "#6fc0b4",
        pillo: "#428f8c",
        cover: "#ffdc70",
        floor: "#704a48",
        floorhi: "#9a6a54",
        rail: "#0c2146",
        slip: "#a58bd6",
        slip2: "#c9c0f0",
        shade: "#523240",
        page: "#fff7e4",
        plant: "#1f5a6c",
        plantlo: "#153f58",
      },
    },
  };

  const big = {
    // nine in the morning. The cardigan is for the air-con
    "work-desk": (k) =>
      r4(k.wall, 0, 0, 72, 64) +
      p2(
        k.sun,
        "M8 4h8l-4.4 11h-8zM18.5 4h8l-4.4 11h-8zM2.8 17h8L6.4 28h-8zM13.3 17h8l-4.4 11h-8z",
      ) +
      r4(k.front, 0, 46, 72, 18) +
      r4(k.top, 0, 41, 72, 6) +
      p2(k.shade, "M40 47l2-3h20l3 3z") +
      g2(
        "screen",
        p2(
          k.dark,
          "M27 8h40q2.5 0 2.5 2.5v25q0 2.5-2.5 2.5H27q-2.5 0-2.5-2.5v-25Q24.5 8 27 8zM43 38h8l2 6H41z",
        ) +
          r4(k.screen, 27.5, 11, 39, 24) +
          p2(k.b, "M30.5 14h9v18h-9zM43 25h13v2.5H43zM43 29.5h17V32H43z") +
          r4(k.a, 43, 14, 20, 8),
      ) +
      p2(k.key, "M39 44.5h17l2 3.5H38z") +
      p2(k.mug, "M61 38h7.5v6q0 2-2 2H63q-2 0-2-2z") +
      r4(k.muglo, 61, 38, 7.5, 2) +
      g2(
        "chair",
        p2(k.dark, "M12 45h9v11h-9zM14 58h5v6h-5z") +
          p2(k.chlo, "M4 53h27q4 0 4 3.5T31 60H4q-4 0-4-3.5T4 53z") +
          p2(k.chhi, "M4 53h27q3 0 3.8 2H.2Q1 53 4 53z") +
          p2(k.ch, "M4 30q.3-4.5 4.8-4.5h15.4q4.5 0 4.8 4.5l1 14q.2 4.5-4 4.5H7q-4.2 0-4-4.5z") +
          p2(k.chhi, "M4 30q.3-4.5 4.8-4.5H12L10.5 48.5H7q-4.2 0-4-4.5z"),
      ) +
      g2(
        "cardigan",
        p2(k.card, "M13 26.5q.5-3 3.5-3H29q4 0 4.5 3.5l1 13.5q0 1.5-1.5 1.5H14.5q-1.5 0-1.5-1.5z") +
          p2(
            k.cardlo,
            "M13 38.5h21.3l.2 2q0 1.5-1.5 1.5H14.5q-1.5 0-1.5-1.5zM18.5 23.5H26q-3.5 4.5-7.5 0z",
          ) +
          p2(k.cardlo, "M26.5 23.7q6-1.2 7 3.3l2 24.5-6 .5q-.5-15-3-28.3z") +
          p2(k.card, "M29.4 48.5l5.9-.5.3 3.5-6 .5z"),
      ),

    // two in the afternoon. The cable just reaches
    "work-cafe": (k) =>
      r4(k.wall, 0, 0, 72, 64) +
      (k.glow ? p2(k.glow, "M21 7h16l15 48H6z") : p2(k.sun, "M22 0h11L19 40H8zM37 0h7L30 40h-7z")) +
      r4(k.floor, 0, 55, 72, 9) +
      r4(k.front, 46, 33, 26, 22) +
      p2(k.frontlo, "M46 33h26v2H46zM54 38h1.5v14H54z") +
      r4(k.wood, 44, 30, 28, 3.5) +
      g2(
        "machine",
        r4(k.cup, 51, 7.5, 5, 4) +
          r4(k.c2, 57.5, 7.5, 5, 4) +
          r4(k.c3, 64, 7.5, 5, 4) +
          p2(k.steel, "M48 13q0-2 2-2h22v19H48z") +
          p2(k.leg, "M51 17h21v8H51z") +
          p2(k.steello, "M54 17h5v3h-5zM64 17h5v3h-5zM48 26h24v4H48z") +
          p2(k.c3, "M54.5 22h4v3h-4zM64.5 22h4v3h-4z") +
          c5(k.c2, 51, 14, 1.1) +
          c5(k.cup, 54.5, 14, 1.1),
      ) +
      g2(
        "lamp",
        r4(k.lamp, 28.3, -1, 1.4, 4) + c5(k.bulb, 29, 8, 2.8) + p2(k.lamp, "M21 8q.5-6 8-6t8 6z"),
      ) +
      g2(
        "plant",
        p2(k.pot, "M-2 49h13l-2 13H0z") +
          p2(k.leaflo, "M4 50Q-8 32-2 12q9 13 7 38z") +
          p2(k.leaf, "M4 50Q3 26 15 15q4 20-9 35z") +
          p2(k.leafhi, "M4.5 50Q3 26 15 15 7 30 4.5 50z"),
      ) +
      e2(k.floorlo, 29, 61, 14, 2) +
      g2(
        "table",
        p2(k.leg, "M27 44h4v16h-4zM20 60q9-4 18 0v1.5H20z") +
          e2(k.toplo, 29, 43.7, 23, 4.2) +
          e2(k.top, 29, 42.2, 23, 4.2),
      ) +
      g2(
        "laptop",
        p2(k.lid, "M20 21q0-2.5 2.5-2.5h21Q46 18.5 46 21l1.5 20.5h-29z") +
          p2(k.lidlo, "M18.7 38.5h28.6l.2 3h-29zM17 41.5h32l1 1.8H16z") +
          c5(k.mark, 33, 29, 2.8),
      ) +
      g2(
        "cup",
        l2(k.cup, 1.5, "M9.5 37q-3.5-.5-3 2t4 2") +
          p2(k.cup, "M9 35h10.5v3.5q0 5-4.3 5h-2Q9 43.5 9 38.5z") +
          e2(k.cuplo, 14.2, 35, 5.3, 1.7) +
          e2(k.coffee, 14.2, 35.1, 4, 1.1),
      ) +
      r4(k.sock, 62.5, 38, 7, 8) +
      g2("cable", l2(k.wire, 1.2, "M49 42.5L64 42") + r4(k.wire, 61.5, 40.2, 4.5, 3.6)),

    // ten, clear air
    skytrain: (k) =>
      r4(k.sky, 0, 0, 72, 64) +
      p2(k.far, "M36 30V8h9v-5h9v9h6V1h9v29z") +
      p2(k.far2, "M45 3h3v20h-3zM60 1h3v22h-3z") +
      p2(k.tree2, "M0 64V56q5-6 11-2 6-5 12 1 8-6 14 1 7-7 14-1 7-6 13 0 4-3 8-1v10z") +
      p2(k.tree, "M38 64q1-7 9-6 6-5 12 0 7-4 13 1v5zM0 64v-4q8-4 13 4z") +
      p2(k.post, "M14 47l24-4-7 8v13H20V53z") +
      p2(k.postlo, "M27 45l11-2-7 8v13h-4zM56 39l10-2-3 4.5V53h-4v-9z") +
      p2(k.beam, "M0 39.5L26 37 72 30v3.5L0 45z") +
      p2(k.under, "M0 45L72 33.5v4L0 51.5z") +
      g2(
        "train",
        p2(k.side, "M22 12L72 17v15L24 39z") +
          p2(k.roof, "M21 10.6q2.5-.8 5-.3L72 16v3.3L24 13.5z") +
          p2(
            k.glass,
            "M29 17.9l9 .6v8L29 26.7zM41 18.7l8.5.6v6.9l-8.5.2zM52 19.5l7 .5v6l-7 .2zM61 20.1l6 .5v5.2l-6 .1zM69 20.7l3 .2v4.8h-3z",
          ) +
          p2(k.line, "M24 31.5L72 28.1v1.6L24 34.4z") +
          p2(
            k.front,
            "M4.5 35L7 18.5q.7-5 5.5-6l7.5-1.7q5.5-1.2 6 3.2v25L7.5 37.8q-3.3-.3-3-2.8z",
          ) +
          p2(k.wind, "M8.3 26.5l1.2-7.2q.5-3 3.2-3.7l6.8-1.5q3.5-.7 3.5 2.4v10.7z") +
          p2(k.glint, "M12 24.8l2.7-8.4 2.8-.6-3 9.1z") +
          p2(k.line, "M5.1 31l20.9.7v2.9L4.7 33.7z") +
          p2(k.lamp, "M7.3 28l3.7.1v2.1l-4-.1zM19.5 28.5h4.3v2.4l-4.3-.1z"),
      ),

    // six, and she weighs it with the round dial
    market: (k) =>
      r4(k.sky, 0, 0, 72, 64) +
      p2(k.low, "M0 8h22l40 46H0z") +
      g2(
        "awning",
        p2(
          k.b,
          "M0 0h72v8q-4.5 6-9 0-4.5 6-9 0-4.5 6-9 0-4.5 6-9 0-4.5 6-9 0-4.5 6-9 0-4.5 6-9 0-4.5 6-9 0z",
        ) +
          p2(
            k.a,
            "M0 0h9v8q-4.5 6-9 0zM18 0h9v8q-4.5 6-9 0zM36 0h9v8q-4.5 6-9 0zM54 0h9v8q-4.5 6-9 0z",
          ),
      ) +
      dots2(k.o, 4.8, [
        [3, 38],
        [12, 38.5],
        [7.5, 31],
      ]) +
      dots2(k.ohi, 1.6, [
        [4.5, 36],
        [13.5, 36.5],
        [9, 29],
      ]) +
      dots2(k.d, 5, [
        [61, 39],
        [70, 38],
      ]) +
      p2(k.leaf, "M57.5 35.5q3.5-3 7 0l-1.8 2.3h-3.4zM66.5 34.5q3.5-3 7 0l-1.8 2.3h-3.4z") +
      p2(k.box, "M-2 41h20l-1 14H-2zM55 41h19v14H56z") +
      r4(k.table, 0, 54, 72, 10) +
      r4(k.tablehi, 0, 54, 72, 2.5) +
      e2(k.shade, 39, 60, 22, 2.5) +
      g2(
        "scale",
        p2(k.o, "M26 25q0-13 11-13.5 10 0 10 13.5z") +
          p2(k.v, "M38 25q0-10 9.5-10.5 9 0 10.5 10.5z") +
          p2(k.m, "M14 25q-.5-9.5 9-11 10.5-1 14 11z") +
          p2(k.mhi, "M18 21q1-4.5 6-5-1 3.5-6 5z") +
          p2(k.vhi, "M49 17q5 .5 6 5-4.5-1-6-5z") +
          p2(k.pan, "M11 24h50v2.5q-5 7.5-15 7.5H26q-10 0-15-7.5z") +
          p2(k.panlo, "M15 30q5 4 11 4h20q6 0 11-4-5 1-10 1H25q-5 0-10-1z") +
          r4(k.bodylo, 31, 33.5, 10, 4) +
          p2(k.body, "M24 36.5h24q1.7 0 2.1 1.7L55 60H17l4.9-21.8q.4-1.7 2.1-1.7z") +
          p2(k.bodylo, "M45 36.5h3q1.7 0 2.1 1.7L55 60h-6z") +
          c5(k.pan, 36, 48, 11.3) +
          c5(k.dial, 36, 48, 9.3) +
          l2(
            k.ink,
            1.4,
            "M36 42.2L36 40M40.5 44.4L42.3 43M41.7 49.3L43.8 49.8M38.5 53.2L39.5 55.2M33.5 53.2L32.5 55.2M30.3 49.3L28.2 49.8M31.5 44.4L29.7 43",
          ) +
          p2(k.ring, "M33.7 51L38.3 40.6 36.8 51.9z") +
          c5(k.ink, 36, 48, 1.7),
      ),

    // noon, and the only shade is ours
    "iced-coffee": (k) =>
      r4(k.sky, 0, 0, 72, 64) +
      r4(k.wall, 0, 11, 72, 23) +
      p2(k.wall2, "M3 20h8v14H3zM53 19h7v8h-7zM64 19h8v15h-8z") +
      r4(k.roof, 0, 0, 72, 11) +
      r4(k.rim, 0, 11, 72, 3) +
      r4(k.table, 0, 41, 72, 23) +
      p2(k.sky, "M50 41h22v9z") +
      r4(k.edge, 0, 60, 72, 4) +
      e2(k.shade, 34, 58, 17, 4) +
      g2(
        "cup",
        e2(k.cup, 0, -46, 17, 4.8) +
          p2(k.cup, "M-16.5-46L-11 0Q0 3 11 0L16.5-46z") +
          e2(k.in, 0, -45.6, 15, 3.6) +
          p2(k.in, "M-15-45.6H15L13.5-33h-27z") +
          p2(k.straw, "M.5-34L9-66h5.5L6-34z") +
          p2(k.straw2, "M.5-34L9-66h2.4L3-34z") +
          e2(k.s, 0, -36, 13.5, 2.4) +
          p2(k.cream, "M-13.5-36Q0-32.5 13.5-36L9.7-2Q0 .5-9.7-2z") +
          p2(
            k.m,
            "M-13.5-36Q0-32.5 13.5-36L11.7-20C9-21.5 8-16 4-16S-2-20.5-5.5-18.5-9-15.5-11.3-16.5z",
          ) +
          p2(
            k.a,
            "M-13.5-36Q0-32.5 13.5-36L12.4-26C10-27.5 8-22 4-22.5S-1.5-26.5-5-25-9.5-21.5-12-22.5z",
          ) +
          p2(k.icelo, "M-11.5-40.5l9-1.8 1.7 8.6-9 1.8zM2.5-40.5l8.6 1.3-1.3 8.2-8.6-1.3z") +
          p2(k.ice, "M-11.5-40.5l6.2-1.2 1.2 6.2-6.2 1.2zM2.5-40.5l6 .9-.9 5.9-6-.9z") +
          p2(
            k.cup,
            "M-12-29l2 .3 1.9 23.7h-1.6zM-17-46q1 5.5 17 5.5T17-46l-1.7-.7Q14-42.5 0-42.5T-15.3-46.7z",
          ),
        "translate(34 57.5)",
      ),

    // five in the afternoon, the sun stands on the water
    sea: (k) =>
      r4(k.sky, 0, 0, 72, 64) +
      r4(k.low, 0, 22, 72, 14) +
      c5(k.sun, 43, 27, 7.5) +
      p2(k.far2, "M24 36l1-11q2-5 5-4 3-1 4 4l2 11z") +
      g2(
        "cliff",
        p2(k.rock, "M-1 36V-1H9q7 2 9.5 8l3 7-1 7 3.5 7-1 6-2 2z") +
          p2(
            k.rocklo,
            "M13 3q4 2 5.5 4l3 7-1 7 3.5 7-1 6-2 2h-7l1-9-3-8 2-8zM5 5l2 10-2 10 1 11H3l-1-12 2-8zM-1 32.5h24l-1 3.5H-1z",
          ) +
          p2(
            k.moss,
            "M-1-1H9q7 2 9.5 8l2 4.5-3.5-.5-2-3-3 1.5-2-4.5L6.5 8 5 4 2 7l-3-1.5zM16.5 21q2.5-3 5.5-.5l-1 3-4 .5zM-1 21q4-3 7 .5l-1 2.5-3-1-3 2z",
          ) +
          p2(k.mosslo, "M12 .2q4.5 2.3 6.5 6.8l2 4.5-3.5-.5Q15 5 12 .2z"),
      ) +
      r4(k.sea, 0, 35, 72, 29) +
      p2(k.glit, "M36 35h15l-3 2.5H39zM33 40h17l-2 2.5H36zM40 45h12l-2 2.5h-8z") +
      p2(k.deep, "M0 54q20 4 40 2 20-3 32 0v8H0z") +
      g2(
        "boat",
        p2(k.hulllo, "M-2 47q26 7 44 0 16-7 21-36l4 1q0 32-14 43-6 4-16 4H-2z") +
          p2(k.hull, "M-2 47q26 7 44 0 16-7 21-36l1.5.4Q62 43 47 52 30 58-2 54z") +
          p2(k.rim, "M-2 45q26 7 43 0 16-7 21-35l2 .5Q60 42 44 49.5 28 55-2 48z"),
      ) +
      g2(
        "ribbons",
        p2(k.r3, "M64.5 27l3 .7q-1 5 .5 9t-1 8l-3-.8q1-4 0-7.5t.5-9.4z") +
          p2(k.r2, "M61 26.5l3.7.9q-1.7 5.5 0 10t-1.4 8.5l-3.3-.9q1.7-4 .3-8t.7-10.5z") +
          p2(k.r1, "M57.2 26l4 1q-2.5 6-.5 11t-2 9l-3.5-1q2.2-4.5.5-9t1.5-11z") +
          p2(k.r1, "M59 22.5l8.6 2.2-.6 3.6-8.8-2.3z") +
          p2(k.r2, "M59.7 19.5l8.3 2-.5 3.2-8.5-2.2z"),
      ),

    // eleven, a good wind on the roof
    laundry: (k) =>
      r4(k.sky, 0, 0, 72, 64) +
      r4(k.wall, 0, 45, 72, 10) +
      r4(k.wallhi, 0, 43, 72, 2.5) +
      g2(
        "tank",
        p2(k.tank, "M53 34q9.5-5 19 0v20H53z") +
          p2(k.tanklo, "M53 39h19v2H53zM53 45h19v2H53zM67 33q3 .2 5 1v20h-5z"),
      ) +
      r4(k.floor, 0, 54, 72, 10) +
      p2(k.shade, "M0 57h10l-3 4H0zM17 57h24l-3 4H14zM44 57h5l-3 4h-5zM54 57h18v4H51z") +
      g2(
        "line",
        l2(k.rope, 1.4, "M-2 9q38 9 76 3") +
          g2(
            "towel",
            p2(k.t1, "M-2 10l14 2.3-3 35q-6 2-11 0z") +
              p2(k.t2, "M-2 19l13.2 1-.5 5.5L-2 24.5zM-2 31l12.2.5-.5 5.5L-2 36.5z") +
              p2(k.tlo, "M9 12l3 .3-3 35-3 .8z"),
          ) +
          g2(
            "shirt",
            p2(k.shirt, "M20 13.5q9 4 16 .7l8 5-3.5 8.5-4-2-2 22q-9 3-18 0l1.5-22-4.5 1.5-2-8.7z") +
              p2(
                k.shirtlo,
                "M36 14.2l8 5-3.5 8.5-4-2-2 22-5 1q4-18 3-33zM22 14.3q7 6 12 .7-6 2-12-.7z",
              ),
          ) +
          g2(
            "sock",
            p2(k.sock, "M46.5 14h5l-1 11q-.5 3-3.5 4.5l-4 2q-3-2-1-4.5 3-2 3.5-4z") +
              r4(k.socklo, 46.3, 14, 5.2, 3),
          ) +
          g2(
            "shorts",
            p2(k.s, "M56 14l17-.8 1 15-7 .6-2-7-2.5 7.5-8-.6z") +
              p2(k.slo, "M56 14l17-.8v3l-17.2.8z"),
          ) +
          p2(k.peg, "M3 9h2v5H3zM21 12h2v5h-2zM34 12h2v5h-2zM48 12h2v5h-2zM58 12h2v5h-2z"),
      ),

    // one in the afternoon. It turns to the sofa, where somebody lay a moment ago
    "stayed-home": (k) =>
      r4(k.wall, 0, 0, 72, 64) +
      r4(k.frame, 44, -2, 30, 27) +
      r4(k.out, 47, -2, 27, 24) +
      r4(k.frame, 60, -2, 2, 24) +
      r4(k.floor, 0, 56, 72, 8) +
      e2(k.floorlo, 24, 62, 15, 2) +
      r4(k.floorlo, 42, 61, 30, 2) +
      g2(
        "curtain",
        p2(
          k.cur,
          "M42 1h14q-1 7 4 11.5t10 5.5l-1.5 3.5-3.5.5-2 3.5-4 0-2.5 3.5-4-.5-3 2.5Q41 22 42 1z",
        ) +
          p2(
            k.curlo,
            "M46 1h2.5q-1 10 3.5 16t8 8.5l-3 3.5q-6-4-8.5-11T46 1zM52.5 1h1.8q-.8 8 4.2 13t9 7l-2.5 2.5q-6-3.5-9.3-9T52.5 1z",
          ) +
          r4(k.rod, 39, -0.5, 33, 2.2),
      ) +
      g2(
        "sofa",
        p2(k.chair, "M45 37q0-5 5-5h24v17H45z") +
          p2(k.chairlo, "M46 46h28v15H46z") +
          p2(k.seat, "M49 46l2.5-10.5q.5-1.8 2.3-1.3l9 2.4q1.7.6 1.2 2.3L62 48z") +
          r4(k.chairhi, 46, 46, 28, 6) +
          p2(k.chairhi, "M40 46q0-4.5 4.3-4.5t4.3 4.5v15H40z") +
          p2(k.blan, "M57 57V48q0-5.5 5-6l12-1v16z") +
          p2(k.blanlo, "M62.5 42q-2.5 7-1 15h3q-1.5-8 1-15.3zM57 54.5h15V57H57z"),
      ) +
      g2(
        "fan",
        p2(k.stand, "M19.5 38h6l1 21h-8zM10 60q0-3.5 5-3.5h15q5 0 5 3.5v1.5H10z") +
          p2(k.standlo, "M23.5 38h2l1 21h-3z") +
          e2(k.ring, 22, 22.5, 17, 18) +
          e2(k.cage, 23, 22.5, 14.8, 16) +
          e2(k.wire, 24, 22.5, 11.8, 12.8) +
          e2(k.cage, 24, 22.5, 10.6, 11.6) +
          g2(
            "blades",
            p2(
              k.blade,
              "M24 22.5q-8-7-2-15 9-1 8 7-1 5-6 8zM24 22.5q10-2 12 6-2 8-9 5-4-4-3-11zM24 22.5q-3 10-11 8-5-7 1-11 6-2 10 3z",
            ) +
              p2(
                k.bladelo,
                "M24 22.5q0-8 6-8-1 5-6 8zM24 22.5q7 5 3 11-4-4-3-11zM24 22.5q-8 3-10-3 6-2 10 3z",
              ),
          ) +
          e2(k.hub, 24, 22.5, 3.2, 3.5),
      ),

    // four, and the sky comes down
    "heavy-rain": (k) =>
      r4(k.road, 0, 0, 72, 64) +
      r4(k.sky, 0, 0, 72, 13) +
      r4(k.lit, 6, 0, 26, 10) +
      r4(k.lit2, 6, 0, 10, 10) +
      p2(k.sky, "M17 0h2v10h-2z") +
      r4(k.kerb, 0, 13, 72, 3) +
      p2(k.refl, "M8 19h22v2H8zM11 23.5h12v2H11z") +
      p2(k.roadhi, "M52 21q10-3 20 0v5q-12 3-19-1-3-2-1-4z") +
      l2(k.streak2, 1.5, "M30 0l-6 17M58 3l-7 19M72 26l-3 9M10 24L5 38M44 8l-4 12") +
      g2(
        "umbrella",
        p2(k.ylo, "M39 34Q58.4 41.5 70.3 52.6Q61.2 59.2 55.3 67.2Q49.1 50.6 39 34") +
          p2(k.y, "M39 34Q49.1 50.6 55.3 67.2Q41.8 67.6 29 70.5Q32.8 52.7 39 34") +
          p2(k.ylo2, "M39 34Q32.8 52.7 29 70.5Q19 64.6 6.8 60.7Q19.1 46.6 39 34") +
          p2(k.y, "M39 34Q19.1 46.6 6.8 60.7Q6.2 51.8 1.7 43.4Q15.9 35.8 39 34") +
          p2(k.yhi, "M39 34Q15.9 35.8 1.7 43.4Q10.8 36.8 16.7 28.8Q25.2 26.8 39 34") +
          p2(k.y2, "M39 34Q25.2 26.8 16.7 28.8Q30.2 28.4 43 25.5Q41.5 24.7 39 34") +
          p2(k.yhi, "M39 34Q41.5 24.7 43 25.5Q53 31.4 65.2 35.3Q55.2 30.8 39 34") +
          p2(k.y, "M39 34Q55.2 30.8 65.2 35.3Q65.8 44.2 70.3 52.6Q58.4 41.5 39 34") +
          p2(k.rod, "M37.5 28.5h3l-.3 6h-2.4z"),
      ) +
      g2("rain", l2(k.streak, 1.7, "M16 0L9 22M48 0l-5 15M70 2l-6 20M35 2l-3 9M4 8L0 20")) +
      g2(
        "drops",
        l2(
          k.drop,
          1.5,
          "M14 27l-3-4M21 24.5l-1-5M28 23.5l2-5M46 22l-1-5M53 25l3-4M60 28.5l4-3M4 37l-4-2",
        ) +
          dots2(k.drop, 1.2, [
            [7, 30],
            [24, 17],
            [49, 16],
            [62, 20],
            [34, 20],
          ]),
      ),

    // three in the afternoon, in the shade of the door. One of your slippers is his pillow
    "nothing-special": (k) =>
      r4(k.wall, 0, 0, 72, 64) +
      p2(k.wallhi, "M0 0h28L13 18H0z") +
      r4(k.walllo, 0, 14, 72, 4) +
      r4(k.frame, 39, -1, 28, 19) +
      r4(k.door, 42, -1, 22, 19) +
      p2(k.doorlo, "M52.4-1h1.4v19h-1.4zM44.5 6h5.5v9h-5.5zM56 6h5.5v9H56z") +
      r4(k.floor, 0, 18, 72, 36) +
      p2(k.lit, "M39 18h28l9 16H0z") +
      r4(k.tile, 0, 53, 72, 11) +
      r4(k.edge, 0, 51.5, 72, 3) +
      p2(
        k.tile2,
        "M-6 60l6-4.5 6 4.5-6 4.5zM12 60l6-4.5 6 4.5-6 4.5zM30 60l6-4.5 6 4.5-6 4.5zM48 60l6-4.5 6 4.5-6 4.5zM66 60l6-4.5 6 4.5-6 4.5z",
      ) +
      p2(k.mat2, "M10 31h53l8 18H2z") +
      p2(k.mat, "M12.5 33.5h48l6 13H6.5z") +
      e2(k.shade, 42, 46, 27, 4) +
      g2(
        "dog",
        p2(k.dog, "M19 38Q17 21 35 15.5 56 11 63 25 68 38 62 45 44 49 28 46 20 45 19 38z") +
          p2(k.doghi, "M35 15.5Q56 11 63 25 51 16.5 38 20.5 28 23.5 23 31 24 19 35 15.5z") +
          l2(k.doglo, 1.5, "M47 44Q41 29 53 28.5 59 28.5 62.5 33") +
          p2(k.doghi, "M58 44H44Q39.5 44.5 40 47.8 40.5 50.6 44 50.6H58z") +
          p2(k.doglo, "M64.5 30Q72 49 57 51.3 52 51.5 49.5 49.8 49 47.3 52 46.8 60 46 60 36z") +
          g2(
            "slippers",
            p2(k.sliplo, "M4 46.5q0 6 8 6h24q7 0 7-4.5z") +
              p2(k.slip, "M4 46.5q0-4.3 8-4.3h24q7 0 7 3.8T36 50.2H12q-8 0-8-3.7z") +
              p2(
                k.slip2,
                "M7.5 45.7Q13 41 20 40.5v2.3Q14 43.5 11.5 46.2 14.5 48.5 20 49v2.3Q12.5 51 7.5 46.9z",
              ),
          ) +
          l2(k.collar, 2.6, "M30.5 17.3Q37 20.5 38 33") +
          p2(k.doglo, "M19 34Q15.5 25 18 17 25 20 28.5 27z") +
          p2(
            k.head,
            "M18 36Q18 26.5 26.5 26 34 26 37.5 31.3L45.5 36.5Q49.5 40 46.5 44.5 41 48.2 30 47.7 17.5 47 18 36z",
          ) +
          p2(k.doglo, "M23.5 26.5Q31 23 35.5 27.5 34 36.5 27.5 39 24.5 32 23.5 26.5z") +
          p2(k.ink, "M42.5 35q5.5-1 6 2.7 0 3-3 3-2.8-2-3-5.7z") +
          l2(k.ink, 1.5, "M33 38q2.5 2.5 5 .5") +
          l2(k.doglo, 1, "M45.5 40.5q-.5 3-5 2.5"),
      ),

    // five to twelve, and nobody works any more
    "next-before-lunch": (k) =>
      r4(k.wall, 0, 0, 72, 64) +
      p2(k.light, "M22 0h17L17 49H0z") +
      r4(k.front, 0, 55, 72, 9) +
      r4(k.top, 0, 48, 72, 7.5) +
      p2(k.dark, "M46 48.5h24l4 5H45z") +
      p2(k.keys, "M48 49.5h21l.7 1.2H47.7zM47.4 51.7h23l.7 1.1h-24z") +
      p2(k.shade, "M2 55q1-2 6-2h28q5 0 7 2z") +
      g2(
        "clock",
        c5(k.ring, 55.5, 18.5, 15.5) +
          c5(k.dial, 55.5, 18.5, 13) +
          l2(k.ink, 1.7, "M55.5 7v2.5M55.5 27.5V30M44 18.5h2.5M64.5 18.5H67") +
          l2(k.ink, 2.8, "M55.5 20l-.4-9.5") +
          l2(k.hand, 2.2, "M56.3 20L50.3 8.5") +
          c5(k.ink, 55.5, 18.5, 2),
      ) +
      g2(
        "tiffin",
        l2(k.metal, 1.8, "M5 45V17Q5 12 10 11.5 13 11 13 8V6H28v2q0 3 3 3.5 5 .5 5 5.5v28") +
          r4(k.st, 15, 4.5, 11, 3.2) +
          r4(k.u, 11, 51, 19, 2.5) +
          p2(
            k.b,
            "M9 18q2-5 11.5-5T32 18zM8.5 20h24v6.5q0 2.7-3 2.7h-18q-3 0-3-2.7zM8.5 31.5h24v6.5q0 2.7-3 2.7h-18q-3 0-3-2.7zM8.5 43h24v6q0 3-3 3h-18q-3 0-3-3z",
          ) +
          p2(
            k.d,
            "M26.5 20h6v6.5q0 2.7-3 2.7h-3zM26.5 31.5h6v6.5q0 2.7-3 2.7h-3zM26.5 43h6v6q0 3-3 3h-3z",
          ) +
          p2(
            k.rim,
            "M8.5 17.5h24q1.2 0 1.2 1.5t-1.2 1.5h-24q-1.2 0-1.2-1.5t1.2-1.5zM8.5 29.3h24q1.2 0 1.2 1.4t-1.2 1.4h-24q-1.2 0-1.2-1.4t1.2-1.4zM8.5 40.8h24q1.2 0 1.2 1.4t-1.2 1.4h-24q-1.2 0-1.2-1.4t1.2-1.4zM17.5 12.3h6v1.8h-6z",
          ) +
          p2(
            k.st,
            "M3.2 22h4.8v2H3.2zM33 22h4.8v2H33zM3.2 33.5h4.8v2H3.2zM33 33.5h4.8v2H33zM3.2 45h4.8v2H3.2zM33 45h4.8v2H33z",
          ),
      ),

    // half past seven, the first bulbs are on
    "next-at-the-table": (k) =>
      r4(k.sky, 0, 0, 72, 64) +
      r4(k.low, 0, 17, 72, 14) +
      p2(k.hedge, "M0 42V24q4-6 9-3 4-7 11-3 6-5 11 1 6-6 12-1 6-6 12 0 5-5 10-1 4-3 7 0v25z") +
      g2(
        "bulbs",
        l2(k.wire, 1.2, "M-2 3q20 11 37 4t39-3") +
          dots2(k.glow, 2.6, [
            [9, 9],
            [23, 11.5],
            [38, 8.5],
            [52, 7],
            [65, 7],
          ]),
      ) +
      p2(k.s1, "M5 26q0-4 4-4h8q4 0 4 4l1 12H3zM51 26q0-4 4-4h8q4 0 4 4l2 12H50z") +
      p2(k.s2, "M28 23q0-4 4-4h8q4 0 4 4l1 12H27z") +
      p2(k.s1lo, "M9 26h2v8H9zM15 26h2v8h-2zM55 26h2v8h-2zM61 26h2v8h-2z") +
      e2(k.edge, 36, 52, 40, 21) +
      e2(k.top, 36, 50, 40, 20) +
      g2(
        "dishes",
        e2(k.platelo, 36, 44, 17, 5.5) +
          e2(k.plate, 36, 43, 17, 5.5) +
          p2(
            k.fish,
            "M23 43q4-5 12-5 6 0 9 3.2l6-3.7-1.3 5.3L51 48l-6-3q-4 3.2-10 3.2-8 0-12-5.2z",
          ) +
          l2(k.fishlo, 1.3, "M31 39.5v7M35.5 39.3v7.5M39.5 40v6.3") +
          l2(k.fork, 1.6, "M52 45.5l7 3.5") +
          e2(k.fork, 50.5, 44.7, 2.8, 1.7) +
          e2(k.platelo, 61, 37.7, 8, 2.7) +
          e2(k.plate, 61, 37, 8, 2.7) +
          p2(k.g, "M55 36.7q1.5-5 6-5t6 5q-6 2-12 0z") +
          p2(
            k.red,
            "M57 35.5l1.5-2 1.3 1-1.5 2zM61 33l2.5.5-.4 1.5-2.5-.5zM63 36.5l1.5-1.7 1.2 1-1.4 1.5z",
          ) +
          p2(k.potlo, "M4 36h15q-1 5.5-7.5 5.5T4 36z") +
          e2(k.broth, 11.5, 36, 7.5, 2.3),
      ) +
      g2("steam", l2(k.steam, 1.6, "M9.5 33q-2-3 0-6t0-6M14 33q-2-3 0-6t0-6")) +
      g2(
        "plates",
        ["translate(20 57)", "translate(52 57)"]
          .map((t, i) =>
            g2(
              "plate",
              p2(
                k.fork,
                "M-13-3h1v2h.7v-2h1v2h.7v-2h1v2.5Q-8.6.6-10 1V9h-1.6V1Q-13 .6-13-.5zM10.7 0h1.6v9h-1.6z",
              ).replace("<path", `<path transform="skewX(${i * 40 - 20})"`) +
                e2(k.fork, i ? 11.2 : 11.8, -1, 1.9, 1.7) +
                e2(k.platelo, 0, 1, 8.5, 3.8) +
                e2(k.plate, 0, 0, 8.5, 3.8) +
                p2(k.rice, "M-5.5 0q1-5 5.5-5t5.5 5q-5.5 2-11 0z"),
              t,
            ),
          )
          .join(""),
      ),

    // a quarter past six, and the wok is on the fire
    "next-stall": (k) =>
      r4(k.wall, 0, 0, 72, 64) +
      l2(k.rib, 1, "M0 9h72M0 19h72M0 29h72") +
      (k.glow ? c5(k.glow, 20, 34, 24) : "") +
      r4(k.walk, 0, 49, 72, 15) +
      r4(k.walklo, 8, 60, 64, 4) +
      r4(k.pole, 57, 16, 2.5, 24) +
      g2(
        "umbrella",
        p2(k.w, "M58-12L30 8l14 7h23l9-4z") +
          p2(k.g, "M58-12L44 15h23z") +
          p2(k.vw, "M30 8l14 7v5l-14-7zM67 15l9-4v5l-9 4z") +
          r4(k.vg, 44, 15, 23, 5) +
          p2(k.patch, "M53 4l7-1 1 9-11.5.5z").replace(
            "/>",
            ` stroke="${k.stitch}" stroke-dasharray="2"/>`,
          ) +
          p2(k.patch2, "M54 4.5h1.5l-.5 7.5h-2.5zM57 4h1.5l.5 7.5h-2z") +
          (k.edge ? l2(k.edge, 1, "M30 13l14 7h23l9-4") : ""),
      ) +
      g2(
        "cart",
        c5(k.ink, 65, 56, 6) +
          c5(k.steel, 65, 56, 3.3) +
          r4(k.steel, 43, 41, 29, 14) +
          p2(k.steello, "M43 41h4v20h-2.5v-6H43z") +
          r4(k.top, 41, 38.5, 31, 3) +
          r4(k.patch, 50, 41.5, 12, 10) +
          p2(k.patch2, "M52.4 41.5h2.4v10h-2.4zM57.2 41.5h2.4v10h-2.4z"),
      ) +
      g2(
        "wok",
        p2(k.steello, "M-8-1V-13H8V-1q-8 3-16 0z") +
          r4(k.ink, -10, -14, 20, 2) +
          p2(k.wok, "M-18.5-30.5Q-15-18 0-18T18.5-30.5z") +
          p2(k.wok3, "M18.5-30.5Q15-18 2-18 12-21.5 13-30.5z") +
          p2(k.wok2, "M-18.5-30.5Q-15-33 0-33T18.5-30.5Q15-28 0-28T-18.5-30.5z") +
          p2(k.soy, "M-16-30q-2-4 5-7 4-4 10-3 7-1 10 2 8 2 7 8-16 3-32 0z") +
          l2(k.nl, 2.2, "M-15-31Q-7-37 0-32T15-32M-10-36Q-4-40 2-36.5T13-35M-12-31q-2 4 0 8") +
          p2(k.leaf, "M-7-34q3-4 6-2-2 4-6 2zM5-33q3-4 6-2-2 4-6 2z") +
          p2(
            k.fire,
            "M-9-14q-5-4-5-9 4 1 5 5 0-4 3-6 3 2 3 5 1-4 3-5 2 1 3 5 0-3 3-5 3 2 3 6 1-4 5-5 0 5-5 9z",
          ) +
          p2(k.fire2, "M-6-14q-3-3 0-7 3 4 0 7zM0-14q-3-3 0-7 3 4 0 7zM6-14q-3-3 0-7 3 4 0 7z") +
          r4(k.blue, -9, -15, 18, 2),
        "translate(20 60.5)",
      ) +
      g2(
        "steam",
        ["8 20) scale(.2", "18 18) scale(.3", "27 20) scale(.2"]
          .map(
            (t) =>
              `<g transform="translate(${t})">${p2(k.steam, "M2 0C-15-9-17-23-4-33 5-40 4-50-7-60 15-56 23-41 12-28 3-18 7-9 2 0z")}</g>`,
          )
          .join(""),
      ),

    // seven in the morning, and he is waiting already. Bike, helmet and the vest on its hook are those of ride.js, in its centimetres: front axle at 0 -28, back axle at 123 -28
    "next-ride": (k) =>
      r4(k.sky, 0, 0, 72, 64) +
      p2(k.wall, "M32 0h40v48H40z") +
      r4(k.road, 0, 48, 72, 16) +
      r4(k.shade, 0, 58, 72, 3) +
      g2(
        "vest",
        ["cast", "v"]
          .map((f) =>
            p2(k[f], "M-8-15Q0-9 8-15L12-12Q9-5 13 0V18H-13V0Q-9-5-12-12z").replace(
              "/>",
              f === "v" ? "/>" : ' transform="translate(3 2)"/>',
            ),
          )
          .join("") +
          l2(k.k, 1, "M-5-13L0-18 5-13") +
          p2(k.vs, "M-13 3h26v4h-26zM-13 10h26v4h-26z"),
        "translate(61 13) rotate(3) scale(.6)",
      ) +
      g2(
        "bike",
        ["", ' transform="translate(123)"']
          .map(
            (t) =>
              `<g${t}>${c5(k.k, 0, -28, 28) + c5(k.s1, 0, -28, 20) + c5(k.k, 0, -28, 17) + l2(k.s1, 4, "M0-46V-28L17-34M11-14L0-28-11-14M0-28L-17-34")}</g>`,
          )
          .join("") +
          p2(k.k2, "M50-46H92V-17H50z") +
          p2(k.s1, "M70-41L126-36V-21L72-23z") +
          p2(k.a, "M-32-42Q-26-64 3-64T31-47H20L11-39H2L0-53Q-17-54-25-40z") +
          p2(k.b, "M50-57Q66-54 84-61L160-83Q157-69 138-61L62-35z") +
          p2(k.b, "M18-100Q5-88 5-81 5-73 25-68L46-20H55L62-42Q49-70 45-100z") +
          p2(k.a, "M18-100Q5-88 5-81 5-73 25-68L46-20Q42-60 32-100z") +
          p2(
            k.k,
            "M66-61Q66-76 84-76T156-84Q160-79 130-72T66-61zM45-100Q52-62 68-57L62-50Q48-62 42-100zM44-109l24 3v6H44z",
          ) +
          c5(k.k, 5, -138, 10) +
          c5(k.k, 58, -136, 10) +
          p2(k.a, "M9-112Q14-121 27-121T49-106L38-95H20Q9-98 9-112z") +
          p2(k.lens, "M7-112L24-119Q29-106 25-97H15Q7-103 7-112z") +
          p2(k.k1, "M-29-96L3-91 18-95 14-71 1-67-21-71z") +
          l2(
            k.k,
            3,
            "M-29-96L-21-71 1-67 14-71 18-95 3-91zM-16-94L-10-69M3-91L1-67M-26-84L2-79 16-83M17-118Q9-122 7-132M45-111Q55-116 56-130M70-18L82 0h8",
          ),
        "translate(12 60) scale(.35)",
      ) +
      g2(
        "helmet",
        p2(k.k, "M-15 0Q-18 9-12 14H1Q-4 7-2 0-9-7-15 0z") +
          p2(k.y, "M-16 0Q-15-18 3-18 19-17 19 1 19 9 16 14 7 17 0 15-5 7-2 1-8-5-16 0z") +
          p2(k.y2, "M19 1Q19 9 16 14 7 17 0 15L-1 11Q16 13 12-14 19-9 19 1z"),
        "translate(43 26.5) scale(.44)",
      ),

    // six, in front of the house. Two chairs, two iced teas, and each straw has the colour of its chair
    "next-home": (k) =>
      r4(k.wall, 0, 0, 72, 64) +
      p2(k.wallhi, "M0 0h22L0 30z") +
      r4(k.low, 0, 38, 72, 6) +
      r4(k.floor, 0, 44, 72, 20) +
      e2(k.floorlo, 36, 58.5, 33, 3) +
      g2(
        "window",
        r4(k.frame, 20, -1, 32, 29) +
          r4(k.glass, 22.5, -1, 27, 26.5) +
          p2(k.cur, "M22.5-1h9q0 15-9 22zM49.5-1h-9q0 15 9 22z") +
          l2(
            k.frame,
            1.2,
            "M22 6h28M22 14h28M29.2-1v27M36-1v27M42.8-1v27M29.2 6l3.4 4-3.4 4-3.4-4zM36 6l3.4 4-3.4 4-3.4-4zM42.8 6l3.4 4-3.4 4-3.4-4z",
          ),
      ) +
      [
        [k.slip, k.slip2, k.sliplo, ' transform="translate(-1)"'],
        [k.green, k.green2, k.greenlo, ' transform="translate(73) scale(-1 1)"'],
      ]
        .map(
          ([f, hi, lo, t]) =>
            `<g data-part="chair"${t}>${p2(lo, "M6 36h5L8.5 58H5zM17 40h4v15h-3z") + p2(f, "M1.5 17Q1 12 6 12l7 .5q4 .5 5 5L21.5 35 8 37z") + l2(k.wall, 1.5, "M6.5 17l3.5 17M10.5 17l3.5 16.5M14.3 18L17.5 33") + p2(hi, "M7 36.5L21 34l9 2.5q0 3.5-3 3.5H11q-4 0-4-3.5z") + p2(f, "M9 39h6l-1 19.5h-4zM22.5 39h6L27 58h-3.5z")}</g>`,
        )
        .join("") +
      g2(
        "table",
        p2(k.leg, "M34.5 46h3v12h-3zM31 57.5h10v2H31z") +
          e2(k.edge, 36, 46.3, 15, 3.8) +
          e2(k.top, 36, 44.8, 15, 3.8) +
          [
            ["translate(30 45.5) scale(.58)", k.slip, -4],
            ["translate(42 45.5) scale(.58)", k.green, 4],
          ]
            .map(([t, s, x]) =>
              g2(
                "glass",
                p2(k.tumbler, "M-9-35L-7-1Q0 2 7-1L9-35z") +
                  p2(k.tea, "M-8-27L-6-3Q0-1 6-3L8-27z") +
                  l2(s, 3, `M0-20L${x}-45`) +
                  p2(k.ice, "M-7-31l6-1 1 6-6 1zM1-26l6 1-1 6-6-1z"),
                t,
              ),
            )
            .join(""),
      ),

    // four in the afternoon in the shade of the garden, and the phone is off. In the evening the lamp is on
    "next-nobody": (k) =>
      r4(k.sky, 0, 0, 72, 64) +
      (k.day
        ? p2(k.beam, "M24 0h25L20 42H-14z") +
          p2(k.sun, "M31 0h11L12 42H-4z") +
          r4(k.lawn, 0, 39, 72, 13) +
          p2(
            k.leaflo,
            "M72-2v28Q61 20 60 9 52 12 45 4 52-1 58-2zM-1-2h24q-3 10-13 9-1 9-11 11zM38-2h13q-5 9-15 5z",
          ) +
          p2(
            k.leaf,
            "M73 2Q62 3 57 12 68 16 73 9zM64-2Q52-3 47 5 57 8 66 1zM-1 3Q7 3 10 12 3 15-1 11zM6-2q9-1 13 6Q11 7 6-2z",
          )
        : c5(k.moon, 55, 9, 5.5) +
          c5(k.sky, 52, 7.5, 4.8) +
          c5(k.glow, 22, 12, 17) +
          c5(k.glow2, 22, 12, 11) +
          p2(k.plantlo, "M72 50Q58 44 56 26q12 6 16 18z") +
          p2(k.plant, "M66 50q-6-16 4-30 6 12 2 30zM0 50V36q7 3 9 14z")) +
      r4(k.floor, 0, 51, 72, 13) +
      p2(k.floorhi, "M0 51h40l8 13H0z") +
      (k.day ? p2(k.dap, "M4 51h17l-7 13H-5z") : "") +
      r4(k.rail, 0, 40, 72, 2.5) +
      p2(
        k.rail,
        "M8 42h2v9H8zM20 42h2v9h-2zM32 42h2v9h-2zM44 42h2v9h-2zM56 42h2v9h-2zM68 42h2v9h-2z",
      ) +
      (k.day
        ? ""
        : g2(
            "lamp",
            r4(k.lampcap, 21, -1, 2, 6) +
              c5(k.lamp, 22, 11.5, 6.5) +
              p2(k.lampcap, "M18 4h8v2.5h-8z"),
          )) +
      e2(k.shade, 32, 58, 20, 1.9) +
      g2(
        "hammock",
        l2(k.rope, 1.5, "M-1 12L10 23.5M73 10L62 21.5") +
          l2(k.rope, 1, "M4 17L13 27M4 17l12 8M68 15L59 25.5M68 15l-12 8.5") +
          p2(k.hin, "M9 22.5Q36 31 63 20.5L57 34H16z") +
          p2(k.pil, "M16 34l3-10.5q1-3 4-2.2l9.5 2.5q3 1 2.2 4L32 38z") +
          p2(k.pillo, "M31.3 23.4l1.2.4q3 1 2.2 4L32 38l-4-1q4-6 3.3-13.6z") +
          p2(k.cover, "M39.5 24l8.5 1.5 9.5-3.8V30l-7 5h-11z") +
          p2(k.page, "M41 21.5q4.5-.5 7.3 2.3 2.7-3.6 7.7-4V30l-6 5h-9z") +
          r4(k.glow2, 47.7, 24, 1.3, 12) +
          p2(k.w, "M9 22.5Q36 43 63 20.5 62 34 51 39.5 37 44.5 22 41 10.5 37 9 22.5z") +
          p2(
            k.h,
            "M10 27Q36 47.5 62.2 25.5l-1 4Q36 50.5 11.5 31.5zM15.5 37Q36 49 56.5 36.5 54 38.5 51 39.5 37 44.5 22 41 18 39.5 15.5 37z",
          ),
      ) +
      g2(
        "slippers",
        e2(k.slip, 57, 57.5, 3, 4) +
          e2(k.slip, 64, 57.5, 3, 4) +
          l2(k.slip2, 1.4, "M54.5 58.5l2.5-3.5 2.5 3.5M61.5 58.5l2.5-3.5 2.5 3.5"),
      ),
  };

  const small = {
    "work-desk": (k) =>
      r4(k.wall, 0, 0, 44, 40) +
      p2(k.sun, "M5 3h7L8.5 12h-7zM1 14h7l-3 7h-7z") +
      r4(k.front, 0, 29, 44, 11) +
      r4(k.top, 0, 25.5, 44, 4.5) +
      g2(
        "screen",
        p2(k.dark, "M17 3.5h24q2 0 2 2v16q0 2-2 2H17q-2 0-2-2v-16q0-2 2-2zM26 23h6l1.5 4h-9z") +
          r4(k.screen, 17.5, 6, 23, 15) +
          r4(k.a, 27, 8, 11, 5) +
          p2(k.b, "M20 8h4.5v11H20zM27 15.5h8V18h-8z"),
      ) +
      p2(k.key, "M25 27.5h11l1 2.5H24z") +
      g2(
        "chair",
        p2(k.dark, "M7 29h5.5v11H7z") +
          p2(k.chlo, "M2 33.5h17q2.5 0 2.5 2.2T19 38H2q-2.5 0-2.5-2.3T2 33.5z") +
          p2(k.ch, "M1.5 19.5q.2-3.5 3.5-3.5h9q3.3 0 3.5 3.5l.5 8.5q0 3.5-3 3.5H4q-3 0-3-3.5z"),
      ) +
      g2(
        "cardigan",
        p2(k.card, "M6.5 16.5q.3-2.2 2.5-2.2h8.5q2.7 0 3 2.5l.6 9.5H6.5z") +
          p2(
            k.cardlo,
            "M6.5 24h14.4l.2 2.5H6.5zM16 14.4q4.7-.6 5.3 2.3l1.2 15-4.2.3q-.3-9.5-2.3-17.6z",
          ) +
          p2(k.card, "M18.2 29.5l4.1-.3.2 2.5-4.2.3z"),
      ),

    "work-cafe": (k) =>
      r4(k.wall, 0, 0, 44, 40) +
      (k.glow ? p2(k.glow, "M13 4h10l8 30H5z") : p2(k.sun, "M12 0h10L14 25H4z")) +
      r4(k.floor, 0, 34, 44, 6) +
      r4(k.front, 28, 20, 16, 14) +
      r4(k.wood, 27, 18, 17, 2.6) +
      g2(
        "machine",
        r4(k.cup, 31.5, 4, 3.5, 3) +
          r4(k.c2, 36, 4, 3.5, 3) +
          r4(k.c3, 40.5, 4, 3.5, 3) +
          r4(k.steel, 30, 6.5, 14, 11.5) +
          r4(k.leg, 32, 9.5, 12, 5.5) +
          p2(k.steello, "M34 9.5h3v2h-3zM39.5 9.5h3v2h-3zM30 16h14v2H30z") +
          p2(k.c3, "M34 13h3v2h-3zM39.5 13h3v2h-3z"),
      ) +
      g2("lamp", c5(k.bulb, 18, 5, 1.9) + p2(k.lamp, "M13 5q.3-5 5-5t5 5z")) +
      g2(
        "plant",
        p2(k.leaflo, "M1 31Q-5 18-1 7q6 9 4 24z") + p2(k.leaf, "M2 31Q2 15 9 8q2 13-5 23z"),
      ) +
      g2(
        "table",
        p2(k.leg, "M17 28h3v9h-3zM12.5 37q6-2.5 12 0v1.2h-12z") +
          e2(k.toplo, 18, 29, 14, 2.9) +
          e2(k.top, 18, 27.8, 14, 2.9),
      ) +
      g2(
        "laptop",
        p2(k.lid, "M13 13.5q0-1.8 1.8-1.8h12.4q1.8 0 1.8 1.8l1 13H12z") +
          p2(k.lidlo, "M11 26.3h20l.6 1.7H10.4z") +
          c5(k.mark, 21, 19, 2),
      ) +
      g2(
        "cup",
        p2(k.cup, "M4.5 21.5H11v2.8q0 3.7-3 3.7h-.5q-3 0-3-3.7z") +
          r4(k.coffee, 5.5, 21.5, 4.5, 1.3),
      ) +
      r4(k.sock, 37.5, 23, 5, 5.5) +
      g2("cable", l2(k.wire, 1.2, "M31 27.4l8-1.6") + r4(k.wire, 36.8, 24.5, 3.2, 2.6)),

    skytrain: (k) =>
      r4(k.sky, 0, 0, 44, 40) +
      p2(k.far, "M25 20V5h6V1h7v19z") +
      p2(k.tree2, "M0 40v-5q5-5 10-1 9-5 14 0 6-6 11-1 5-3 9 0v7z") +
      p2(k.post, "M8.5 30l15-2.5-4.5 5.5v7h-6v-6z") +
      p2(k.postlo, "M17 28.6l6.5-1.1L19 33v7h-2zM35 25l6-1-2 2.5V33h-2.5v-5.5z") +
      p2(k.beam, "M0 25l16-1.5L44 19v2.5L0 29z") +
      p2(k.under, "M0 29l44-7.5v2.7L0 33.5z") +
      g2(
        "train",
        p2(k.side, "M14 7.5l30 3v9.8L15 24.8z") +
          p2(k.roof, "M13 6.4q1.5-.5 3.2-.3L44 9.7v2.2L15 8.3z") +
          p2(
            k.glass,
            "M18.5 11l6.5.5v5.3l-6.5.2zM27.5 11.7l6.5.5v4.3l-6.5.2zM36.5 12.4l7.5.6v3.2l-7.5.2z",
          ) +
          p2(k.line, "M15 19.5l29-2v1.7L15 22z") +
          p2(k.front, "M2.3 22L4 11.3q.4-3 3.4-3.7l4.8-1.1q3.8-.8 3.8 2.3v16L4.3 24q-2.2-.2-2-2z") +
          p2(k.wind, "M5 17l.8-4.8q.3-1.9 2-2.3l4.2-1q2.2-.4 2.2 1.5V17z") +
          p2(k.line, "M2.7 19.7l13.3.5v2L2.4 21.6z") +
          p2(k.lamp, "M4 17.7h2.5v1.5H3.8zM12 17.8h2.6v1.6H12z"),
      ),

    market: (k) =>
      r4(k.sky, 0, 0, 44, 40) +
      p2(k.low, "M0 5h13l25 29H0z") +
      g2(
        "awning",
        p2(k.b, "M0 0h44v5q-3 4-6 0-4 4.5-8 0-4 4.5-8 0-4 4.5-8 0-4 4.5-8 0-3 4-6 0z") +
          p2(k.a, "M0 0h6v5q-3 4-6 0zM14 0h8v5q-4 4.5-8 0zM30 0h8v5q-4 4.5-8 0z"),
      ) +
      dots2(k.o, 3.3, [
        [1.5, 23.5],
        [7.5, 23.5],
      ]) +
      dots2(k.d, 3.3, [
        [37.5, 23.5],
        [43.5, 23],
      ]) +
      p2(k.box, "M-1 25h12l-.7 10H-1zM34 25h11v10H34.5z") +
      r4(k.table, 0, 34, 44, 6) +
      r4(k.tablehi, 0, 34, 44, 1.6) +
      g2(
        "scale",
        p2(k.o, "M15.5 16q0-8.5 7-8.5 6.5 0 6.5 8.5z") +
          p2(k.v, "M23 16q0-6.5 6-6.5T35.5 16z") +
          p2(k.m, "M8.5 16q0-6.5 6-7 7-.5 8.5 7z") +
          p2(k.pan, "M6.5 15.5h31v1.6q-3 4.9-9 4.9h-13q-6 0-9-4.9z") +
          r4(k.bodylo, 18.5, 21.5, 7, 2.5) +
          p2(k.body, "M15 23.5h14q1.2 0 1.4 1.2L33.5 38h-23l3.1-13.3q.2-1.2 1.4-1.2z") +
          c5(k.pan, 22, 30.8, 7) +
          c5(k.dial, 22, 30.8, 5.7) +
          l2(k.ink, 1.2, "M22 25.8v1.6M17 30.8h1.6M25.4 30.8h1.6M22 34.2v1.6") +
          p2(k.ring, "M20.3 33L23.7 26.3 23 33.8z") +
          c5(k.ink, 22, 30.8, 1.2),
      ),

    "iced-coffee": (k) =>
      r4(k.sky, 0, 0, 44, 40) +
      r4(k.wall, 0, 7, 44, 14) +
      p2(k.wall2, "M1 12h5.5v9H1zM34 12h6v9h-6z") +
      r4(k.roof, 0, 0, 44, 7) +
      r4(k.rim, 0, 7, 44, 2) +
      r4(k.table, 0, 25, 44, 15) +
      p2(k.sky, "M32 25h12v5z") +
      e2(k.shade, 21, 36.5, 11, 2.5) +
      g2(
        "cup",
        e2(k.cup, 0, -29, 11, 3.3) +
          p2(k.cup, "M-10.7-29L-7.2 0Q0 2 7.2 0L10.7-29z") +
          e2(k.in, 0, -28.5, 9.5, 2.2) +
          p2(k.in, "M-9.5-28.5h19L8.6-20H-8.6z") +
          p2(k.straw, "M0-21L5.5-41.5H9.2L4-21z") +
          e2(k.s, 0, -22, 8.6, 1.6) +
          p2(k.cream, "M-8.6-22Q0-19.8 8.6-22L6.2-1.3Q0 .3-6.2-1.3z") +
          p2(
            k.a,
            "M-8.6-22Q0-19.8 8.6-22L7.7-13.7C5.9-15 5.2-10.7 2.6-11.1S-1-14.3-3.2-13-6.2-10.1-7.3-10.7z",
          ) +
          p2(k.icelo, "M-7.4-25.5l6-1.1 1.1 5.8-6 1.1zM1.6-25.3l5.8.9-.9 5.5-5.8-.9z") +
          p2(k.ice, "M-7.4-25.5l4.2-.8.8 4.3-4.2.8zM1.6-25.3l4.2.6-.6 4-4.2-.6z") +
          p2(k.cup, "M-11-29q.5 4 11 4T11-29L9.7-29.5Q9-27 0-27T-9.7-29.5z"),
        "translate(21 36.3)",
      ),

    sea: (k) =>
      r4(k.sky, 0, 0, 44, 40) +
      r4(k.low, 0, 13, 44, 9) +
      c5(k.sun, 26, 16, 5) +
      g2(
        "cliff",
        p2(k.rock, "M-1 22V-1h6q4.5 1.5 6 5.5l1.5 4.5-.5 4 2 4.5-1.5 4.5z") +
          p2(
            k.rocklo,
            "M8.5 2.5q2 1 2.5 2l1.5 4.5-.5 4 2 4.5-1.5 4.5H8.5l.5-6-1.5-5zM2.5 4L4 10 2.5 22H0z",
          ) +
          p2(
            k.moss,
            "M-1-1h6q4.5 1.5 6 5.5l1.3 3.8-3-.5L7.5 5 6 7 4 4 1.5 6-1 5zM10 13.5q1.8-2 3.5-.5l-.3 2.2-3 .3z",
          ),
      ) +
      r4(k.sea, 0, 21, 44, 19) +
      p2(k.glit, "M21 21h10l-2 2h-6zM20 25h9l-1 2h-7z") +
      g2(
        "boat",
        p2(k.hulllo, "M-2 29q16 4 26 0 10-4 13-23l3.5 1Q41 28 33 35.5q-4 3-10 3H-2z") +
          p2(k.hull, "M-2 29q16 4 26 0 10-4 13-23l1.5.5Q38 27 28 32.5 18 36-2 34z") +
          p2(k.rim, "M-2 27.5q16 4 26 0 9-4 12-21.5l2 .5Q36 26.5 26.5 30.5q-9 4-28.5 0z"),
      ) +
      g2(
        "ribbons",
        p2(k.r2, "M37.5 16.5l3 .8q-1.2 3.7 0 6.7t-.8 5.5l-2.7-.8q1.2-2.7.2-5.4t.3-6.8z") +
          p2(k.r1, "M34 15.5l3.3.9q-1.8 4-.2 7.6t-1.3 6.5l-3-.9q1.6-3 .3-6.3t.9-7.8z") +
          p2(k.r1, "M35.3 12.5l5.9 1.5-.6 3.5-6.3-1.7z"),
      ),

    laundry: (k) =>
      r4(k.sky, 0, 0, 44, 40) +
      r4(k.wall, 0, 29, 44, 7) +
      g2(
        "tank",
        p2(k.tank, "M31 25q6.5-3.5 13 0v11H31z") +
          p2(k.tanklo, "M31 28h13v1.6H31zM31 32h13v1.6H31z"),
      ) +
      r4(k.floor, 0, 35, 44, 5) +
      g2(
        "line",
        l2(k.rope, 1.3, "M-1 6q23 5 46 2") +
          g2(
            "towel",
            p2(k.t1, "M-1 6.5l6.5 1.2-1.5 22q-2 .8-5 .4z") +
              p2(k.t2, "M-1 13l6.2.5-.3 4L-1 17zM-1 21l5.6.3-.3 4L-1 25z"),
          ) +
          g2(
            "shirt",
            p2(k.shirt, "M11.5 9q6 2.5 11 .3l6 3.7-2.5 6-3-1.3-1 13q-6 2-12 0l1-13-3.5 1L5 12.7z") +
              p2(k.shirtlo, "M22.5 9.3l6 3.7-2.5 6-3-1.3-1 13-3 .7q2-10 1.5-21z"),
          ) +
          g2(
            "sock",
            p2(k.sock, "M30 9.5h4l-.7 7q-.3 2-2.3 3l-2.5 1.2q-2.3-1.2-.8-3 2-1.2 2.1-2.7z"),
          ) +
          g2("shorts", p2(k.s, "M36 9.3l9-.6v12h-3.5L40 15.5 38.5 21l-3.7-.3z")) +
          p2(
            k.peg,
            "M12.5 7.5h1.6v3.5h-1.6zM21 7.5h1.6v3.5H21zM31.2 8h1.6v3h-1.6zM38 7.5h1.6v3.5H38z",
          ),
      ),

    "stayed-home": (k) =>
      r4(k.wall, 0, 0, 44, 40) +
      r4(k.frame, 27, -1, 18, 16) +
      r4(k.out, 29, -1, 16, 14) +
      r4(k.floor, 0, 35, 44, 5) +
      g2(
        "curtain",
        p2(
          k.cur,
          "M26 1h9q-.5 4.5 2.5 7t5.5 3.5l-1 2.3-2.5.4-1.3 2.3-2.7-.2-1.7 2.2-2.3-.2-1.5 1.3Q25.5 14 26 1z",
        ) +
          p2(k.curlo, "M30 1h2q-.5 6 2 9.5t4.5 5L36.5 18Q33 15.5 31.7 11.5T30 1z") +
          r4(k.rod, 24.5, 0, 20, 1.6),
      ) +
      g2(
        "sofa",
        p2(k.chair, "M28.5 24q0-3.5 3.5-3.5H45V30H28.5z") +
          r4(k.chairlo, 29, 29, 16, 9) +
          p2(k.seat, "M30.5 29.5l1.6-6.8q.4-1.3 1.7-1l5 1.3q1.2.4.9 1.6l-1.3 5z") +
          r4(k.chairhi, 29, 28.7, 16, 4) +
          p2(k.chairhi, "M25.5 29q0-3 2.6-3t2.6 3v9h-5.2z") +
          p2(k.blan, "M35.5 35.5v-6q0-3.5 3-3.8l6.5-.7v10.5z") +
          r4(k.blanlo, 35.5, 34, 9, 1.5),
      ) +
      g2(
        "fan",
        p2(k.stand, "M11.5 24h4l.7 13h-5.4zM6 38q0-2.5 3-2.5h9q3 0 3 2.5v1H6z") +
          e2(k.ring, 13.5, 14, 11.5, 12) +
          e2(k.cage, 14, 14, 9.7, 10.2) +
          g2(
            "blades",
            p2(
              k.blade,
              "M14.5 14q-5-4.5-1-9.5 6-.5 5 4.5-1 3-4 5zM14.5 14q7-1 7.5 4-1.5 5-6 3-2.5-2.5-1.5-7zM14.5 14q-2 6.5-7.5 5-3-4.5 1-7 4-1.2 6.5 2z",
            ),
          ) +
          c5(k.hub, 14.5, 14, 2.2),
      ),

    "heavy-rain": (k) =>
      r4(k.road, 0, 0, 44, 40) +
      r4(k.sky, 0, 0, 44, 7) +
      r4(k.lit, 3, 0, 15, 5.5) +
      r4(k.kerb, 0, 7, 44, 2) +
      p2(k.refl, "M5 11.5h11v1.6H5z") +
      p2(k.roadhi, "M35 12q5-1 10 0v3q-6 1-10-1z") +
      l2(k.streak2, 1.4, "M43 17l-2 5M6 15l-3 8") +
      g2(
        "umbrella",
        p2(k.ylo, "M24 21Q35.8 26.3 43.1 33.4Q37.5 37.5 33.9 42.6Q30.1 32 24 21") +
          p2(k.y, "M24 21Q30.1 32 33.9 42.6Q25.6 42.9 17.7 44.7Q20.1 33.3 24 21") +
          p2(k.ylo2, "M24 21Q20.1 33.3 17.7 44.7Q11.6 40.9 4.1 38.5Q11.6 29.5 24 21") +
          p2(k.y, "M24 21Q11.6 29.5 4.1 38.5Q3.7 32.9 0.9 27.6Q9.7 22.7 24 21") +
          p2(k.yhi, "M24 21Q9.7 22.7 0.9 27.6Q6.5 23.5 10.1 18.4Q15.4 17 24 21") +
          p2(k.y2, "M24 21Q15.4 17 10.1 18.4Q18.4 18.1 26.3 16.3Q25.4 15.7 24 21") +
          p2(k.yhi, "M24 21Q25.4 15.7 26.3 16.3Q32.4 20.1 39.9 22.5Q33.9 19.5 24 21") +
          p2(k.y, "M24 21Q33.9 19.5 39.9 22.5Q40.3 28.1 43.1 33.4Q35.8 26.3 24 21") +
          p2(k.rod, "M23 17h2.2l-.3 4h-1.6z"),
      ) +
      g2("rain", l2(k.streak, 1.5, "M10 0L5 15M30 0l-3 9M43 1l-4 13M21 1l-2 6")) +
      g2("drops", l2(k.drop, 1.4, "M12.5 14.5L11 11M17.5 13.5l1.5-3M31.5 14.5l1.5-3M4 21l-3-1.5")),

    "nothing-special": (k) =>
      r4(k.wall, 0, 0, 44, 40) +
      p2(k.wallhi, "M0 0h17L8 10H0z") +
      r4(k.frame, 25, -1, 16, 11) +
      r4(k.door, 27, -1, 12, 11) +
      r4(k.doorlo, 32.5, -1, 1.2, 11) +
      r4(k.floor, 0, 10, 44, 24) +
      p2(k.lit, "M25 10h16l5 10H2z") +
      r4(k.tile, 0, 34, 44, 6) +
      r4(k.edge, 0, 32.5, 44, 2.4) +
      p2(
        k.tile2,
        "M5 37.8l4-2.8 4 2.8-4 2.8zM18 37.8l4-2.8 4 2.8-4 2.8zM31 37.8l4-2.8 4 2.8-4 2.8z",
      ) +
      p2(k.mat2, "M5 20h34l5 11H0z") +
      p2(k.mat, "M7 22h30l3.5 7.5H3.5z") +
      g2(
        "dog",
        p2(
          k.dog,
          "M11 24Q10 12 21.5 8.5 35.5 5.5 40 15 43 24 39 29 27 31.5 17 29.5 11.5 29 11 24z",
        ) +
          p2(k.doghi, "M21.5 8.5Q35.5 5.5 40 15 32 9.8 23.5 12 17 14 14 19 14.5 11 21.5 8.5z") +
          p2(k.doghi, "M34 28Q31.5 17.5 37 17 39.5 17 41 20L38 28z") +
          p2(k.doghi, "M37 27.8H27.5Q25 28.2 25.3 30.2 25.8 32.2 28 32.2H37z") +
          p2(k.doglo, "M41 19Q45.5 31.5 36 32.7 33 32.9 31.5 31.5 31.5 29.8 33 29.5 38 29 38 23z") +
          g2(
            "slippers",
            p2(k.sliplo, "M1.5 30q0 4 5.5 4h15q4.5 0 4.5-3z") +
              p2(k.slip, "M1.5 30q0-3.2 5.5-3.2h15q4.5 0 4.5 2.7T22 32.4H7q-5.5 0-5.5-2.4z") +
              p2(
                k.slip2,
                "M4 29.3Q7.5 26 12.5 25.8v1.9Q9 28 7 29.7 9 31.2 12.5 31.5v1.9Q7 33 4 30.3z",
              ),
          ) +
          l2(k.collar, 2, "M19 9.8Q23 12.5 24 20.5") +
          p2(k.doglo, "M11.5 21.5Q9 15 10.3 9.3 15.5 12 18 17z") +
          p2(
            k.head,
            "M10.5 23Q10.5 16.5 16.5 16.3 21.5 16.3 24 20L29 23.5Q31.7 26 29.7 28.8 26 31 18.5 30.7 10.2 30.3 10.5 23z",
          ) +
          p2(k.doglo, "M14 16.5Q19 14 22.3 17 21.3 23 17 25 14.8 20.5 14 16.5z") +
          p2(k.ink, "M27 22.3q4-.7 4.3 2.2 0 2.3-2.3 2.3-2-1.5-2-4.5z") +
          l2(k.ink, 1.3, "M20.5 24.8q2 1.8 3.8.3"),
      ),

    "next-before-lunch": (k) =>
      r4(k.wall, 0, 0, 44, 40) +
      p2(k.light, "M13 0h9L9 31H0z") +
      r4(k.front, 0, 34.5, 44, 5.5) +
      r4(k.top, 0, 30, 44, 5) +
      p2(k.dark, "M27 30.5h14l2.5 3h-17z") +
      g2(
        "clock",
        c5(k.ring, 33, 11.8, 10.3) +
          c5(k.dial, 33, 11.8, 8.3) +
          l2(k.ink, 1.4, "M25.7 11.8h1.7M38.6 11.8h1.7M33 17.4v1.7") +
          l2(k.ink, 2.2, "M33 13L32.8 6.8") +
          l2(k.hand, 1.8, "M33.5 13L29.7 5.5") +
          c5(k.ink, 33, 12, 1.5),
      ) +
      g2(
        "tiffin",
        l2(k.metal, 1.5, "M3 29V12q0-3.5 3-4 1.8-.3 1.8-2V4h8.4v2q0 1.7 1.8 2 3 .5 3 4v17") +
          r4(k.st, 8.5, 2.8, 7, 2.3) +
          p2(
            k.b,
            "M5.8 12q1-3.5 6.2-3.5t6.2 3.5zM5.3 13h13.4v3.8q0 1.8-2 1.8H7.3q-2 0-2-1.8zM5.3 20.5h13.4v3.7q0 1.8-2 1.8H7.3q-2 0-2-1.8zM5.3 28h13.4v4.2q0 1.8-2 1.8H7.3q-2 0-2-1.8z",
          ) +
          p2(
            k.d,
            "M15.3 13h3.4v3.8q0 1.8-2 1.8h-1.4zM15.3 20.5h3.4v3.7q0 1.8-2 1.8h-1.4zM15.3 28h3.4v4.2q0 1.8-2 1.8h-1.4z",
          ) +
          p2(k.rim, "M4.5 11.5h15v2h-15zM4.5 18.8h15v2h-15zM4.5 26.2h15v2h-15z") +
          p2(k.st, "M1.8 15h3v1.5h-3zM19.2 15h3v1.5h-3zM1.8 22.5h3V24h-3zM19.2 22.5h3V24h-3z"),
      ),

    "next-at-the-table": (k) =>
      r4(k.sky, 0, 0, 44, 40) +
      r4(k.low, 0, 10, 44, 9) +
      p2(k.hedge, "M0 26V15q3-4 7-1 5-5 9 0 5-4 9 0 5-4 9 0 5-4 10-1v13z") +
      g2(
        "bulbs",
        l2(k.wire, 1.2, "M-1 2q14 7 24 3t22-2") +
          dots2(k.glow, 2, [
            [7, 6.5],
            [17, 7.5],
            [28, 5],
            [38, 4.5],
          ]),
      ) +
      p2(k.s1, "M3 16q0-3 3-3h5q3 0 3 3l.5 8H2zM30 16q0-3 3-3h5q3 0 3 3l1 8H29.5z") +
      p2(k.s2, "M16.5 14.5q0-3 3-3h5q3 0 3 3l.5 8H16z") +
      e2(k.edge, 22, 33, 26, 14) +
      e2(k.top, 22, 31.5, 26, 13) +
      g2(
        "dishes",
        e2(k.platelo, 22, 26, 12.5, 4.3) +
          e2(k.plate, 22, 25.3, 12.5, 4.3) +
          p2(
            k.fish,
            "M12.5 25.3q3-3.7 8.7-3.7 4.3 0 6.8 2.3l4.3-2.5-1 4 1.5 3.5-4.8-2q-2.5 2.2-6.8 2.2-5.7 0-8.7-3.8z",
          ) +
          l2(k.fishlo, 1.3, "M18.8 22.5v5.3M22.5 22.5v5.3") +
          l2(k.fork, 1.4, "M34 27.5l5 2.5") +
          e2(k.fork, 33.2, 27, 1.9, 1.3),
      ) +
      g2(
        "plates",
        e2(k.platelo, 22, 35.7, 7.5, 3) +
          e2(k.plate, 22, 35, 7.5, 3) +
          p2(k.rice, "M17 35q.8-4.3 5-4.3t5 4.3q-5 1.5-10 0z") +
          p2(
            k.fork,
            "M9.5 31.8h1v1.7h.8v-1.7h1v1.7h.8v-1.7h1v2.2q0 1.2-1.5 1.5V41h-1.6v-5.5q-1.5-.3-1.5-1.5zM31.7 34h1.6v7h-1.6z",
          ) +
          e2(k.fork, 32.5, 33.2, 1.7, 1.6),
      ),

    "next-stall": (k) =>
      r4(k.wall, 0, 0, 44, 40) +
      l2(k.rib, 1, "M0 5h44M0 11h44M0 17h44M0 23h44") +
      (k.glow ? c5(k.glow, 13, 21, 15) : "") +
      r4(k.walk, 0, 30, 44, 10) +
      r4(k.pole, 35, 10, 2, 15) +
      g2(
        "umbrella",
        p2(k.w, "M36-8L18.5 5.5l9 4H41l6-3z") +
          p2(k.g, "M36-8L27.5 9.5H41z") +
          p2(k.vw, "M18.5 5.5l9 4v3.5l-9-4.5zM41 9.5l6-3V10l-6 3z") +
          r4(k.vg, 27.5, 9.5, 13.5, 3.5) +
          p2(k.patch, "M32.5 1.5l5-.5 1 7-8 .5z") +
          p2(k.patch2, "M33.5 1.5h1v7h-1.5zM35.5 1h1v7H35z") +
          (k.edge ? l2(k.edge, 1, "M18.5 9l9 4H41l6-3") : ""),
      ) +
      g2(
        "cart",
        c5(k.ink, 40, 35, 3.8) +
          c5(k.steel, 40, 35, 1.8) +
          r4(k.steel, 27.5, 25.5, 17, 9) +
          r4(k.top, 26.3, 24, 18, 2.2) +
          r4(k.patch, 31, 26.2, 7.5, 6) +
          r4(k.patch2, 33.5, 26.2, 2.5, 6),
      ) +
      g2(
        "wok",
        p2(k.steello, "M-5.3-.5V-8H5.3v7.5Q0 1-5.3-.5z") +
          r4(k.ink, -6, -9, 12, 1.7) +
          p2(k.wok, "M-11.7-19.2Q-9.4-11.3 0-11.3T11.7-19.2z") +
          p2(k.wok3, "M11.7-19.2Q9.4-11.3 1.3-11.3 7.6-13.5 8.2-19.2z") +
          p2(k.wok2, "M-11.7-19.2Q-9.4-21 0-21T11.7-19.2Q9.4-17.4 0-17.4T-11.7-19.2z") +
          p2(k.soy, "M-10-19q-1-2.5 3-4.5 2.5-2.5 6-2 5-.5 6.5 1.5 5 1 4.5 5-10 2-20 0z") +
          l2(
            k.nl,
            1.6,
            "M-9.5-19.5q5-4 9.5-.5t9.5-.5M-6-22.5q4-2.5 7.5 0t6.5.5M-6-19.5q-1.5 2.5 0 5",
          ) +
          p2(k.leaf, "M-3-21.5q2-2.5 4.5-1-1.5 2.5-4.5 1z") +
          p2(
            k.fire,
            "M-6-9q-3-2.5-3-5.5 2.5.5 3.5 3 0-2.5 2-4Q-1.5-14-1.5-12-1-14.5 0-15.5 1-14.5 1.5-12 1.5-14 3.5-15.5q2 1.5 2 4 1-2.5 3.5-3 0 3-3 5.5z",
          ) +
          p2(
            k.fire2,
            "M-3.8-9q-2-2 0-4 2 2 0 4zM0-9q-2.5-2.5 0-5 2.5 2.5 0 5zM3.8-9q-2-2 0-4 2 2 0 4z",
          ) +
          r4(k.blue, -6, -10, 12, 2),
        "translate(13 38.3)",
      ) +
      g2(
        "steam",
        ["5 12.5) scale(.16", "12 11) scale(.19", "18 12.5) scale(.14"]
          .map(
            (t) =>
              `<g transform="translate(${t})">${p2(k.steam, "M2 0C-15-9-17-23-4-33 5-40 4-50-7-60 15-56 23-41 12-28 3-18 7-9 2 0z")}</g>`,
          )
          .join(""),
      ),

    "next-ride": (k) =>
      r4(k.sky, 0, 0, 44, 40) +
      p2(k.wall, "M19 0h25v32H23z") +
      r4(k.road, 0, 30, 44, 10) +
      r4(k.shade, 0, 36.8, 44, 2) +
      g2(
        "vest",
        p2(k.v, "M-9-15Q0-7 9-15L13-12Q9-5 13 0V17H-13V0Q-9-5-13-12z") +
          p2(k.vs, "M-13 1h26v5h-26zM-13 10h26v5h-26z") +
          l2(k.k, 3, "M-6-14L0-20 6-14"),
        "translate(36 8.5) rotate(4) scale(.34)",
      ) +
      g2(
        "bike",
        ["", ' transform="translate(123)"']
          .map((t) => `<g${t}>${c5(k.k, 0, -28, 28) + c5(k.s1, 0, -28, 17)}</g>`)
          .join("") +
          p2(k.k2, "M44-38L62-46H100V-17H62L50-24z") +
          p2(k.s1, "M70-41L122-38V-20L72-23z") +
          p2(k.a, "M-32-42Q-26-66 3-66 27-66 32-46H20L11-36 0-38V-52Q-17-53-25-38z") +
          p2(k.b, "M50-57Q66-54 84-61L162-85Q157-65 138-57L62-33z") +
          p2(k.k, "M64-59Q64-78 84-78 120-79 158-88 160-79 130-72T64-59z") +
          p2(k.b, "M18-100Q5-88 5-81 5-73 25-68L46-18Q53-13 58-24L64-42Q49-70 47-100z") +
          p2(k.a, "M18-100Q5-88 5-81 5-73 25-68L43-27Q44-60 32-100z") +
          p2(k.k, "M45-100Q54-62 70-57L62-47Q46-62 41-100zM44-111l26 3v9l-26-3z") +
          l2(k.k, 5, "M20-110Q11-116 8-128M45-106Q57-112 58-127M72-20L82-2h10") +
          c5(k.k, 5, -133, 13) +
          c5(k.k, 61, -132, 13) +
          p2(k.a, "M9-112Q14-121 27-121T50-106Q46-93 36-93H20Q9-96 9-112z") +
          p2(k.lens, "M6-112L25-120Q30-106 26-95H15Q6-101 6-112z") +
          p2(k.k, "M-34-99L3-92 23-97 15-68 1-64-22-69z") +
          p2(k.k1, "M-24-89l11 2 3 15-9-2zM-5-86l8 1-1 14-4-1zM10-85l5-2-4 15-4 1z"),
        "translate(7.6 38.2) scale(.212)",
      ) +
      g2(
        "helmet",
        p2(k.k2, "M-16 0Q-19 9-13 15H1Q-4 7-2 0-9-8-16 0z") +
          p2(k.y, "M-16-1Q-15-19 3-19 20-18 20 1 20 9 17 15 7 18 0 16-5 7-2 1-8-6-16-1z") +
          p2(k.y2, "M20 1Q20 9 17 15 7 18 0 16L-1 11Q16 13 12-15 20-9 20 1z"),
        "translate(25.5 17.8) scale(.29)",
      ),

    "next-home": (k) =>
      r4(k.wall, 0, 0, 44, 40) +
      p2(k.wallhi, "M0 0h13L0 18z") +
      r4(k.low, 0, 24, 44, 4) +
      r4(k.floor, 0, 28, 44, 12) +
      e2(k.floorlo, 22, 36.8, 20, 2) +
      g2(
        "window",
        r4(k.frame, 12, -1, 20, 18) +
          r4(k.glass, 14, -1, 16, 16) +
          p2(k.cur, "M14-1h5q0 9-5 14zM30-1h-5q0 9 5 14z") +
          l2(k.frame, 1.2, "M13 5h18M19.3-1v17M24.7-1v17"),
      ) +
      [
        [k.slip, k.slip2, k.sliplo, ' transform="translate(-.7)"'],
        [k.green, k.green2, k.greenlo, ' transform="translate(44.7) scale(-1 1)"'],
      ]
        .map(
          ([f, hi, lo, t]) =>
            `<g data-part="chair"${t}>${p2(lo, "M3 22h3.5L5.5 36H2.5zM10.5 25H13v9.5h-2z") + p2(f, "M.5 10.5Q0 6.5 3.5 6.5l5 .3q3 .2 3.5 3.2L14 22 4.5 23.5z") + l2(k.wall, 1.5, "M4 10l2 11M8.3 10.5l2 10") + p2(hi, "M4 22.5l9.5-1.5 5.5 1.8q0 2.7-2.5 2.7H6.5q-2.5 0-2.5-3z") + p2(f, "M5.5 24.5h4.3l-.6 12.3H6zM14 24.5h4L17 36.5h-2.5z")}</g>`,
        )
        .join("") +
      g2(
        "table",
        p2(k.leg, "M21 29h2v7.5h1.5v1.5h-5v-1.5H21z") +
          e2(k.edge, 22, 29, 10, 2.6) +
          e2(k.top, 22, 28, 10, 2.6) +
          [
            ["translate(18 28.6) scale(.41)", k.slip, -4],
            ["translate(26 28.6) scale(.41)", k.green, 4],
          ]
            .map(([t, s, x]) =>
              g2(
                "glass",
                p2(k.tumbler, "M-9-33L-7-1Q0 2 7-1L9-33z") +
                  p2(k.tea, "M-8-25L-6-3Q0-1 6-3L8-25z") +
                  l2(s, 4, `M0-20L${x}-44`) +
                  p2(k.ice, "M-7-30l7-1 1 7-7 1z"),
                t,
              ),
            )
            .join(""),
      ),

    "next-nobody": (k) =>
      r4(k.sky, 0, 0, 44, 40) +
      (k.day
        ? p2(k.beam, "M13 0h16L10 27H-8z") +
          p2(k.sun, "M18 0h7L6 27H-2z") +
          r4(k.lawn, 0, 26, 44, 8) +
          p2(
            k.leaflo,
            "M44-1v18Q36 12 35.5 5 31 7 26 2.5 30-1 34-1zM-1-1h13Q10 6 4 5.5 4 10-1 11z",
          ) +
          p2(k.leaf, "M45 1q-7 1-10 7 7 2 10-3zM38-1q-6-1-9 3 6 2 10-2zM-1 2q5 0 6 5-4 1-6-1z")
        : c5(k.moon, 33, 6, 3.8) +
          c5(k.sky, 31, 5, 3.2) +
          c5(k.glow, 13, 7, 11) +
          c5(k.glow2, 13, 7, 7) +
          p2(k.plant, "M41 33q-5-10 2-20l2 20z")) +
      r4(k.floor, 0, 33, 44, 7) +
      p2(k.floorhi, "M0 33h24l5 7H0z") +
      (k.day ? p2(k.dap, "M3 33h9l-4 7H-2z") : "") +
      r4(k.rail, 0, 27, 44, 1.8) +
      (k.day ? "" : g2("lamp", r4(k.lampcap, 12.3, -1, 1.4, 4) + c5(k.lamp, 13, 6.5, 4.2))) +
      g2(
        "hammock",
        l2(k.rope, 1.3, "M-1 7l7.5 7.5M45 6l-7.5 7.5M2.5 10.5l7.5 5.5M41.5 9.5L34 15") +
          p2(k.hin, "M5.5 14Q22 19 38.5 13L35 21.5H9z") +
          p2(k.pil, "M10 21l1.8-6.3q.7-2 2.7-1.3l5.5 1.7q2 .7 1.3 2.7L19 24z") +
          p2(k.cover, "M24 15.5l5.3 1 6-2.5V19l-5 3.5H24z") +
          p2(k.page, "M24.8 13.8q3-.3 4.5 1.6 1.7-2.4 5-2.7V19l-4 3.5h-5.5z") +
          r4(k.glow2, 28.7, 15.5, 1.2, 7) +
          p2(k.w, "M5.5 14Q22 27 38.5 13 38 21.5 31.5 24.7 23 27.8 14 25.7 6.5 23 5.5 14z") +
          p2(k.h, "M6.2 17Q22 30 37.8 16.2l-.8 2.9Q22 32.5 7.3 20.2z"),
      ) +
      g2(
        "slippers",
        e2(k.slip, 23, 36.5, 2.2, 2.9) +
          e2(k.slip, 28.5, 36.5, 2.2, 2.9) +
          l2(k.slip2, 1.1, "M21 37.3l2-2.8 2 2.8M26.5 37.3l2-2.8 2 2.8"),
      ),
  };

  PARTS[PARTS.length] = {
    names: Object.keys(big),
    draw: ({ name, theme, width }) =>
      width < 60
        ? `<svg viewBox="0 0 44 40">${small[name](P[theme][KEY[name]])}</svg>`
        : `<svg viewBox="0 0 72 64">${big[name](P[theme][KEY[name]])}</svg>`,
  };
  const KEY = {
    "work-desk": "desk",
    "work-cafe": "cafe",
    skytrain: "train",
    market: "market",
    "iced-coffee": "coffee",
    sea: "sea",
    laundry: "laundry",
    "stayed-home": "fan",
    "heavy-rain": "rain",
    "nothing-special": "nothing",
    "next-before-lunch": "lunch",
    "next-at-the-table": "table",
    "next-stall": "stall",
    "next-ride": "ride",
    "next-home": "home",
    "next-nobody": "nobody",
  };
})();
const n13 = (v) => +v.toFixed(1);
const p3 = (f, d) => `<path fill="${f}" d="${d}"/>`;
const c6 = (f, x, y, q) => `<circle fill="${f}" cx="${x}" cy="${y}" r="${q}"/>`;
const e3 = (f, x, y, a, b) => `<ellipse fill="${f}" cx="${x}" cy="${y}" rx="${a}" ry="${b}"/>`;
const l3 = (f, w, d) => `<path fill="none" stroke="${f}" stroke-width="${w}" d="${d}"/>`;
const g3 = (part, s, t) => `<g data-part="${part}"${t ? ` transform="${t}"` : ""}>${s}</g>`;
const at2 = (s, x, y, k = 1) =>
  `<g transform="translate(${x} ${y})${k === 1 ? "" : ` scale(${k})`}">${s}</g>`;
const r5 = (f, x, y, w, h) => p3(f, `M${x} ${y}h${w}v${h}h${-w}z`);
// A swimming ring that lies flat: ten parts, pink and white. a = its outer radius, w = how thick it is, n = the length of one part.
const ring = (k, a, w, n) => {
  const band = (f, more) =>
    `<circle fill="none" stroke="${f}" stroke-width="${w}" r="${a - w / 2}"${more}/>`;
  return (
    e3(k.pinklo, 0, 2, a, n13(a * 0.6)) +
    `<g transform="scale(1 .6)">${c6(k.pinklo, 0, 0, a - w + 1) + c6(k.lo, 0, 2, a - w) + band(k.pink, "") + band(k.w, ` stroke-dasharray="${n}"`)}</g>`
  );
};
// A young coconut, cut open for drinking, with its straw: 24 wide, standing on y = 0.
const coconut = (k) =>
  p3(k.cocolo, "M-11-10q0-9 4-11H7q4 2 4 11Q11 1 0 1T-11-10z") +
  p3(k.coco, "M-11-10q0-9 4-11H3q4 2 4 11Q7-1 0 1-11 1-11-10z") +
  p3(k.cocohi, "M-8.8-11q0-6 2.4-7.5 2-.5 1.5 2-2 3-1.5 8.5-2.4 1-2.4-3z") +
  p3(k.flesh, "M-8.7-18.5L-5.5-24h11l3.2 5.5q-8.7 4-17.4 0z") +
  p3(k.fleshlo, "M2.5-24h3l3.2 5.5q-2 1-4.7 1.6z") +
  e3(k.hole, 0, -24, 4.2, 1.5) +
  l3(k.straw, 1.8, "M0-23.8L3.8-35l5.7-2");
// The taxi from the side, its nose to the left: an ordinary four-door sedan, 65 wide, standing on y = 42.
const sedan = (k) =>
  p3(k.lo, "M11.5 38a6 6 0 0 1 12 0zM48 38a6 6 0 0 1 12 0z") +
  p3(k.tyre, "M32 18.5h13v2H32z") +
  p3(k.lamp, "M33 15h11q.8 0 1 .8l.8 3.4H31.2l.8-3.4q.2-.8 1-.8z") +
  p3(
    k.m,
    "M4 34.5q-.5-3.8 3-5 6-2.3 14.5-3l8.5-5.3q2-1.2 4.5-1.2h10.5q3 0 5 1.3l7.5 4.9h8q2.5 0 3 2.3l.5 6.5q0 3.5-2.5 3.5H7q-3 0-3-4z",
  ) +
  p3(
    k.hi,
    "M7 29.5q6-2.3 14.5-3l8.5-5.3q2-1.2 4.5-1.2h10.5q3 0 5 1.3l7.5 4.9h8q2 0 2.7 1.5H22q-10 .5-17 3 .6-.8 2-1.2z",
  ) +
  p3(k.win, "M24.5 26.2l6.5-4.1q1.3-.8 2.8-.8h4.2v4.9zM39.7 21.3h5q2 0 3.5 1l6 3.9H39.7z") +
  p3(k.lo, "M4 34.8h65.5q0 3.7-2.5 3.7H7q-3 0-3-3.7zM38.3 27.7h1v7h-1zM55 27.7h1l-3 5.5v-2z") +
  p3(k.lamp, "M5 30.8q3-2 8.5-2.5l-1.8 2.8-7 1z") +
  p3(k.sign, "M64 27.7h5l.4 3.3H65z");
const shoeS = (k, b, hi, lo) =>
  p3(hi, "M11 5l1-5.5q2-1.3 4 0l1 4z") +
  p3(b, "M1 13.5L1.5 3Q2 .2 4.5.4q1.5.3 2 2 3 2 6 0l1.5-2q1.5-1.2 3 0l6 6.8q6.5 1.3 7 6.3z") +
  p3(lo, "M1 13.5L1.5 6q5 1.5 6 7.5z") +
  p3(hi, "M23 13.5q0-4.5 1.5-6 5.5 1.5 6 6z") +
  p3(k.w, "M0 13h30.5q1.5.5 1.5 2.5 0 2-2.5 2H2q-2 0-2-2z") +
  l3(k.lace, 1.6, "M13 6.5l3.5-3M16 9l3.5-3");
const grip = (k) =>
  l3(k.metal, 3.6, "M-34 9L-64 15L-76 23") +
  l3(k.edge, 8, "M-22 16L-44 21") +
  p3(k.ink, "M-40 15L-78 25C-82 27-81 37-77 37L-38 30z") +
  p3(k.edge, "M-40 15L-78 25L-77 28.5L-40 19z");
// Light on moving water: flat slivers, each [x, y, width, height].
const ripples = (f, list) =>
  p3(
    f,
    list
      .map(([x, y, w, h]) => `M${x} ${y}q${n13(w / 2)}-${h} ${w} 0q-${n13(w / 2)} ${h}-${w} 0z`)
      .join(""),
  );
// A car from behind, 20 wide, standing on y = 0. It brakes: three red lights, and their red on the road below.
const lights = (k, y = 0) =>
  p3(k.red, `M-.4 ${y - 9.6}h3.8v4.4H-.4zM16.6 ${y - 9.6}h3.8v4.4h-3.8z`) +
  p3(k.core, `M.5 ${y - 8.8}h2v1.5h-2zM17.5 ${y - 8.8}h2v1.5h-2z`) +
  p3(k.lampy, `M-.4 ${y - 5.2}h3.8v1.4H-.4zM16.6 ${y - 5.2}h3.8v1.4h-3.8z`);
const shine = (k) =>
  p3(k.streak, "M-.5-1h6.5l-1 7H.5zM14-1h6.5l-1 7H15z") + p3(k.ink, "M2-3h4v3H2zM14-3h4v3h-4z");
// A trainer from the side, its heel to the left: 47 x 27, and a simpler one of 32 x 18 for the small picture.
const shoe = (k, b, hi, lo) =>
  p3(k.in, "M3.5 5q7-6 17-4l-2 10H6z") +
  p3(hi, "M17 7l1-8q3-2 6 0l2 6z") +
  p3(b, "M2 21L2.5 5Q3 1 6.5 1 9 1 10 4.5q4.5 3 9 0l2-3q2-2 4 0l9 9.5q10 2 11 10z") +
  p3(hi, "M21 1.5q2-2 4 0l9 9.5q-3 0-4 2L19 4.5zM35 21q0-7 2-9.5 8 2 9 9.5z") +
  p3(lo, "M2 21L2.5 9q7 2 9 12z") +
  p3(k.w, "M1 20h44q3 1 3 4 0 3-4 3H4q-3 0-3-3z") +
  r5(k.wlo, 1, 24.5, 46.5, 1.5) +
  l3(k.lace, 1.8, "M19 9l5-4M22.5 11.5l5-4M26 14l5-4");
const bar = (k) =>
  grip(k) +
  `<g transform="scale(-1 1)">${grip(k)}</g>` +
  p3(k.m, "M-36 60C-38 32-32 8-17-8C-8-15 8-15 17-8C32 8 38 32 36 60z") +
  p3(k.hi, "M-36 60C-38 32-32 8-17-8C-8-15 8-15 17-8C6-10-7-7-14 2C-23 15-26 36-25 60z") +
  p3(k.lo, "M36 60C38 32 32 8 17-8C22 8 25 32 23 60z") +
  e3(k.ink2, 0, 12, 21, 14) +
  e3(k.ink, 0, 12, 18, 11.5) +
  l3(k.needle, 2.6, "M1 17.5L-11 13");
const back = (f, top, k) =>
  shine(k) +
  p3(top, "M3-9L5-14.3q.5-1.5 2-1.5h6q1.5 0 2 1.5L17-9z") +
  p3(k.win, "M5-9.8l1.4-4.2h7.2l1.4 4.2z") +
  r5(k.red, 8, -11, 4, 1.2) +
  p3(f, "M0-7q0-3.3 3-3.3h14q3 0 3 3.3v5.5H0z") +
  lights(k);
// A bus from behind, 20 wide.
const coach = (k) =>
  shine(k) +
  p3(k.bus, "M0-25q0-3 3-3h14q3 0 3 3v23.5H0z") +
  p3(k.win, "M2.5-24h15v8h-15z") +
  r5(k.cream, 0, -13.5, 20, 9) +
  lights(k);
// The hour: every picture is a small place at one exact hour. Dark is the same place, later in the evening.
(() => {
  // The handlebar of the coral motorbike, as in ride.js (MIRROR and cockpit), seen from the seat. 0 0 is the middle of the bar.
  const MIRROR = "M-26 2C-28-14-20-22 0-23C20-24 28-16 27 0C26 14 18 19-2 19C-19 19-25 15-26 2z";
  const mirror = (k, x, y, a, q, inside) =>
    `<g transform="translate(${x} ${y}) rotate(${a}) scale(${q})">${p3(k.glass, MIRROR)}${inside}${l3(k.frame, 6, MIRROR)}</g>`;

  const P = {
    light: {
      bus: {
        sky: "#f0c878",
        low: "#fbe2a4",
        far: "#dcb06c",
        far2: "#cf9d5e",
        road: "#b88d68",
        shade: "#96705a",
        line: "#f8e2b6",
        red: "#d9483e",
        hi: "#f0705a",
        lo: "#b5373a",
        cream: "#fff3da",
        creamlo: "#e5cfa8",
        band: "#4aa57c",
        win: "#35466e",
        pane: "#d8ebe8",
        glint: "#f8fcf4",
        tyre: "#2b3c5c",
        hub: "#cfd6d6",
        tea: "#f58d3c",
        teahi: "#ffbd76",
        bag: "#fdeede",
        lamp: "#fff6c8",
        seat: "#5aa5b0",
        amber: "#ffb13d",
        rail: "#e8eef0",
      },
      taxi: {
        day: 1,
        sky: "#9fdcec",
        far2: "#c9e8ea",
        a: "#b5dcc8",
        b: "#fff0cd",
        pane: "#7fa9b8",
        leaf: "#86c67e",
        leaflo: "#63ad74",
        awn: "#ff9d5c",
        pole: "#6f7f92",
        road: "#a9b4c0",
        m: "#f2619b",
        hi: "#ff93ba",
        lo: "#c9407f",
        win: "#33587a",
        lamp: "#fff1a8",
        sign: "#e8473f",
        tyre: "#2b3f5a",
        metal: "#e6eef0",
        walk: "#ecdfcd",
        kerb: "#ffffff",
        kerblo: "#ffcb4a",
        contact: "#74849a",
        dash: "#ffffff",
      },
      moto: {
        sky: "#d6efb4",
        sun: "#f8fbd8",
        far: "#a5d8a0",
        hill: "#7fc48b",
        f1: "#8ccf6a",
        f2: "#6bb95c",
        road: "#8ba3a6",
        roadlo: "#7a9698",
        line: "#fbf8de",
        ink: "#2b3a5c",
        ink2: "#1e2947",
        m: "#e2694f",
        hi: "#f07a5f",
        lo: "#d65d49",
        glass: "#ffe0bd",
        tower: "#b58fb4",
        ground: "#9fc08a",
        metal: "#b3c3cf",
        needle: "#f99a6c",
        frame: "#2b3a5c",
        edge: "#4d6188",
        sideline: "#f6f7ea",
      },
      walk: {
        sky: "#ffe0ba",
        tree: "#8fc07c",
        treelo: "#68a572",
        ban: "#7db95e",
        banhi: "#b3d986",
        grass: "#b3d986",
        leaf: "#7db95e",
        path: "#f6e0ba",
        deck: "#e2b083",
        seam: "#b98560",
        b: "#3f86b4",
        hi: "#64a8d0",
        lo: "#2e6894",
        w: "#ffffff",
        wlo: "#b5dbec",
        in: "#1f4a70",
        skin: "#ffe3c6",
        pad: "#eeb18a",
        lace: "#ffffff",
        b2: "#8fc3de",
        b2hi: "#b5dbec",
        b2lo: "#6ba6c6",
        h1: "#62b3b8",
        r1: "#c77a55",
        post: "#9a5744",
        h2: "#b98560",
        r2: "#6ba6c6",
        win: "#1f4a70",
      },
      jam: {
        sky: "#8c6cc0",
        mid: "#ec8fa0",
        low: "#ffb56b",
        fly: "#8069b3",
        road: "#57457f",
        road2: "#685494",
        red: "#ff4a38",
        glow: "#b85a80",
        a: "#5f5596",
        b: "#83709f",
        c1: "#4a5c96",
        win: "#33305f",
        win2: "#463f78",
        y: "#ffce3a",
        yhi: "#ffe382",
        g: "#38977a",
        glo: "#29806f",
        plate: "#fff3cf",
        tis: "#ffffff",
        ink: "#2b2850",
        box: "#f2a0b4",
        w: "#c7b9dd",
        halo: "#d9405a",
        core: "#ff9f7c",
        pink: "#dd6a9c",
        pinkhi: "#f592b6",
        white: "#dcd5ea",
        whitelo: "#bfb4da",
        blue: "#4787ba",
        bluehi: "#6ba6d0",
        bus: "#bf4650",
        cream: "#eed6b6",
        streak: "#c8406a",
        lampy: "#ffe9a0",
        opink: "#f5677e",
        owhite: "#f5b3b8",
        oblue: "#8f86b0",
        obus: "#f0a08c",
        og: "#a8805c",
        oy: "#ff9a3c",
      },
      airport: {
        sky: "#f5a3b5",
        mid: "#fbbfb2",
        low: "#ffe2bd",
        tar: "#c48fae",
        frame: "#fff0ee",
        framelo: "#e3bccb",
        floor: "#d98fa5",
        floorhi: "#ffd9cb",
        shade: "#b06d90",
        y: "#ffcb36",
        hi: "#ffe388",
        lo: "#e29f2a",
        ink: "#3c3f66",
        metal: "#dfe3ee",
        body: "#ffffff",
        bodylo: "#dccfe0",
        fin: "#2f9aa4",
        finlo: "#237c8c",
        band: "#8fdcd2",
        pil: "#8d7fd0",
        pillo: "#7b70c0",
        tag: "#f07a5f",
        cup: "#ffffff",
        cuplo: "#e6d3dc",
        sleeve: "#f07a5f",
        lid: "#3c3f66",
      },
      boat: {
        sky: "#7ccdf2",
        sun: "#b5e4f8",
        isle: "#5fb389",
        islelo: "#47997c",
        sand: "#ffe7b4",
        sea: "#2f9fd4",
        sea2: "#55b8e0",
        deep: "#2487bd",
        w: "#ffffff",
        wlo: "#cfe3ee",
        line: "#2f6f9f",
        bot: "#e2604c",
        win: "#274b70",
        foam: "#eefbff",
        o: "#f0764a",
        v: "#8f82d2",
        gr: "#7fc46c",
        y: "#ffd34f",
        strap: "#3a3f6a",
        wood: "#a8754f",
        woodhi: "#cf9a68",
        rope: "#ffe7b4",
        cloud: "#eefaff",
        olo: "#cf5836",
        vlo: "#806ca8",
        mat: "#ffd34f",
        matlo: "#e2a638",
      },
      hills: {
        sky: "#aebdf0",
        low: "#f9d5d2",
        glow: "#fff0d0",
        far: "#93a0dd",
        r2: "#7686cc",
        r3: "#5c69b0",
        near: "#4f4580",
        nearhi: "#6f63a4",
        mist: "#eef0ff",
        mist2: "#d2d9f8",
        t: "#f78a3c",
        hi: "#ffb15c",
        lo: "#d76233",
        door: "#fff1ae",
        door2: "#ffd25e",
        grass: "#433a70",
        spark: "#ffe58a",
      },
      fall: {
        leaf: "#27796a",
        back: "#3a9d7c",
        light: "#a8d88a",
        dark: "#1f6254",
        rock: "#cbaa78",
        rocklo: "#7c684f",
        w: "#ffffff",
        wlo: "#bfe8e4",
        pool: "#34b8a2",
        poolhi: "#8fe3cc",
        pooldeep: "#20988c",
        trunk: "#6e4a44",
        trunkhi: "#96685a",
        c: "#fff6e6",
        clo: "#f0d8c0",
        check: "#e2553fb8",
        frond: "#55b06a",
        rockhi: "#8db85f",
        rockmid: "#a98a62",
        mist: "#cdeee4",
      },
      park: {
        sky: "#f6e6a2",
        sun: "#fff6cf",
        city: "#e3d18c",
        lake: "#9ccdb0",
        lakehi: "#f8f0b8",
        bank: "#7fb36a",
        grass: "#b9cf5e",
        shade: "#8aab4a",
        leaf: "#67ad5c",
        leaflo: "#3f8d72",
        leafhi: "#95c45a",
        trunk: "#7c5343",
        trunkhi: "#a87655",
        tyre: "#2d4260",
        b: "#2f7fb0",
        blo: "#24658f",
        seat: "#3b5474",
        basket: "#c98a52",
        baslo: "#9c6540",
        lamp: "#fff6cf",
        rim: "#e3b078",
      },
      pool: {
        water: "#3ec9e6",
        hi: "#a5eef6",
        lo: "#1fa5cc",
        edge: "#ffffff",
        edgelo: "#bfe2ea",
        deck: "#ffe3b4",
        wet: "#efc48c",
        hedge: "#63bd83",
        hedge2: "#3f9d80",
        pink: "#ff78a6",
        pinkhi: "#ffa6c6",
        pinklo: "#e0518a",
        w: "#fff8f2",
        metal: "#f2f7fa",
        metallo: "#8fb0c4",
        tile: "#8fd8e6",
        coco: "#9ccc5a",
        cocohi: "#c6e488",
        cocolo: "#72aa44",
        flesh: "#fffbe8",
        fleshlo: "#ead9b0",
        hole: "#8a7454",
        straw: "#ff7a3d",
        ink: "#34466a",
      },
    },
    dark: {
      bus: {
        sky: "#5b4c84",
        low: "#92709f",
        far: "#473c70",
        far2: "#3b3162",
        road: "#373056",
        shade: "#272143",
        line: "#c4b0d4",
        red: "#c9433c",
        hi: "#e56a52",
        lo: "#8f2e38",
        cream: "#f3dcb4",
        creamlo: "#b9936f",
        band: "#3a8a6c",
        win: "#ffd877",
        pane: "#ffeeb8",
        glint: "#fff8dc",
        tyre: "#1a2340",
        hub: "#a3a9b4",
        tea: "#dd6526",
        teahi: "#f79a50",
        bag: "#fffaf0",
        lamp: "#fff3b8",
        seat: "#a8584a",
        amber: "#ffe49a",
        rail: "#8d6a5a",
      },
      taxi: {
        sky: "#0f3a4c",
        far: "#0b2e3f",
        far2: "#17495a",
        lit: "#ffd877",
        lit2: "#f0875f",
        road: "#1c3448",
        wet: "#174a5b",
        m: "#e6548f",
        hi: "#ff86b0",
        lo: "#a8306c",
        win: "#15293f",
        glint: "#33566e",
        lamp: "#fff0a8",
        glow: "#235c68",
        sign: "#ff5b4d",
        tyre: "#071a28",
        refl: "#b8457c",
        refl2: "#f0d488",
        plate: "#ffdc70",
        metal: "#b5c8cf",
        shop: "#f0a650",
        shoplo: "#4c5250",
        wetlo: "#0a2533",
        beam: "#3a6f70",
        reflhi: "#d9629a",
        walk: "#2c5f6c",
        kerb: "#b9ccd0",
        kerblo: "#1f4555",
        contact: "#0a1826",
        dash: "#c9c3a4",
      },
      moto: {
        sky: "#1f5a55",
        sun: "#3f7d62",
        far: "#1f4f4c",
        hill: "#1b4844",
        f1: "#2b6a48",
        f2: "#215a42",
        road: "#3a5661",
        roadlo: "#284350",
        line: "#ffe9a8",
        ink: "#14213c",
        ink2: "#0c162b",
        m: "#da644c",
        hi: "#ec765c",
        lo: "#c65444",
        glass: "#f0a070",
        tower: "#7c4f7c",
        ground: "#4f5a5c",
        metal: "#8fa6b8",
        needle: "#f08c62",
        lit: "#7d7c62",
        frame: "#4f7599",
        edge: "#33507a",
        sideline: "#a9bdb8",
      },
      walk: {
        sky: "#4a5793",
        tree: "#2f5566",
        treelo: "#25485a",
        ban: "#2f6a5c",
        banhi: "#4f8c69",
        grass: "#2f6a5c",
        leaf: "#4f8c69",
        path: "#c8a592",
        deck: "#9a6a72",
        seam: "#6e4458",
        b: "#3a7cab",
        hi: "#5f9fc8",
        lo: "#275a84",
        w: "#fbeedb",
        wlo: "#c8a592",
        in: "#16304c",
        skin: "#fcdcbc",
        pad: "#d99f7a",
        lace: "#fbeedb",
        b2: "#79b0d0",
        b2hi: "#a3d0e4",
        b2lo: "#5688ac",
        h1: "#2f7088",
        r1: "#6e4458",
        post: "#16304c",
        h2: "#6e4458",
        r2: "#275a84",
        win: "#ffdc78",
        dusk: 1,
      },
      jam: {
        sky: "#3a2470",
        mid: "#7c356f",
        low: "#d9663f",
        fly: "#25174f",
        road: "#2b1f50",
        road2: "#392a63",
        red: "#ff4a38",
        glow: "#8f2f5a",
        a: "#4a3a80",
        b: "#655488",
        c1: "#37487e",
        win: "#1b1740",
        win2: "#2a2354",
        y: "#ffdc50",
        yhi: "#ffe98a",
        g: "#37966c",
        glo: "#256f58",
        plate: "#ffeeb8",
        tis: "#fff6e6",
        ink: "#120e2e",
        box: "#d97c98",
        w: "#9c8cc0",
        halo: "#c22c48",
        core: "#ff9f7c",
        pink: "#c9558a",
        pinkhi: "#dc6c90",
        white: "#b9b2d4",
        whitelo: "#948bb8",
        blue: "#35709f",
        bluehi: "#4f8dba",
        bus: "#a8383f",
        cream: "#dcc09a",
        streak: "#a82a50",
        lampy: "#ffe9a0",
        opink: "#dc4a68",
        owhite: "#c98a9c",
        oblue: "#6e5580",
        obus: "#d97a62",
        og: "#86604a",
        oy: "#f08a3a",
      },
      airport: {
        sky: "#5c2858",
        mid: "#93405f",
        low: "#e2805a",
        tar: "#3c1f48",
        frame: "#8a5c86",
        framelo: "#5f3a66",
        floor: "#4a2348",
        floorhi: "#a8586a",
        shade: "#331838",
        y: "#ffdc50",
        hi: "#ffe98a",
        lo: "#d98743",
        ink: "#1f1c40",
        metal: "#b3b0cc",
        body: "#f1e6ee",
        bodylo: "#a68fb4",
        fin: "#2f8f9c",
        finlo: "#206c7e",
        band: "#7cccc4",
        pil: "#8878cc",
        pillo: "#6658a8",
        tag: "#ee765b",
        cup: "#fbeef0",
        cuplo: "#b79ab8",
        sleeve: "#ee765b",
        lid: "#1f1c40",
      },
      boat: {
        sky: "#1c4f86",
        sun: "#2c6496",
        isle: "#1f5f5c",
        islelo: "#184e50",
        sand: "#c9a070",
        sea: "#145080",
        sea2: "#22689a",
        deep: "#0f3f6a",
        w: "#eaf1f6",
        wlo: "#9db8cf",
        line: "#3a78a8",
        bot: "#d0553f",
        win: "#ffdc70",
        foam: "#a9d3e6",
        o: "#ea6f45",
        v: "#8878cc",
        gr: "#6bb05c",
        y: "#ffdc70",
        strap: "#1c2048",
        wood: "#5f4048",
        woodhi: "#8f6052",
        rope: "#e0c08c",
        cloud: "#2c6496",
        olo: "#bd4f34",
        vlo: "#6454a6",
        mat: "#ffdc70",
        matlo: "#c98f45",
      },
      hills: {
        sky: "#1f2a66",
        low: "#70417c",
        glow: "#c9705c",
        far: "#333f84",
        r2: "#28336f",
        r3: "#202a5c",
        near: "#171d44",
        nearhi: "#4a3a66",
        mist: "#8a90b8",
        mist2: "#525f9c",
        t: "#f78a3c",
        hi: "#ffc071",
        lo: "#c9552e",
        door: "#fff3bc",
        door2: "#ffd877",
        grass: "#10163a",
        spark: "#ffe58a",
      },
      fall: {
        leaf: "#154a44",
        back: "#1b5a4c",
        light: "#22624a",
        dark: "#0e3836",
        rock: "#b98c6c",
        rocklo: "#40393e",
        w: "#e6f6f4",
        wlo: "#8fc4c4",
        pool: "#1b7f7c",
        poolhi: "#58b5a5",
        pooldeep: "#115f64",
        trunk: "#3a2a38",
        trunkhi: "#70484a",
        c: "#fff3dc",
        clo: "#e0c0a6",
        check: "#e2553fb8",
        frond: "#2c7355",
        rockhi: "#44764f",
        rockmid: "#6d5850",
        mist: "#77aea8",
        dusk: "#d98a76",
      },
      park: {
        sky: "#b5603c",
        sun: "#ec9a58",
        city: "#8a4a4e",
        lake: "#4a6f70",
        lakehi: "#7ba098",
        bank: "#2f6350",
        grass: "#5b7a44",
        shade: "#9a9c55",
        leaf: "#2f6446",
        leaflo: "#20503f",
        leafhi: "#4f7f48",
        trunk: "#4a2f38",
        trunkhi: "#8f5a44",
        tyre: "#14203c",
        b: "#4592c4",
        blo: "#2d6c98",
        seat: "#26365a",
        basket: "#f2c88c",
        baslo: "#b0713f",
        lamp: "#ffe9a0",
        lit: "#f6c070",
        halo: "#e0a868",
        rim: "#ffe2ad",
      },
      pool: {
        water: "#1688b0",
        hi: "#5fd0de",
        lo: "#0f6690",
        edge: "#f3e6d6",
        deck: "#c08560",
        wet: "#94604c",
        hedge: "#1f5f55",
        hedge2: "#184c48",
        pink: "#f5699a",
        pinkhi: "#ff9cc0",
        pinklo: "#b83f74",
        w: "#fff0e2",
        metal: "#dbe6ee",
        metallo: "#7f9db8",
        tile: "#3f7f9c",
        coco: "#7fb356",
        cocohi: "#a9d27c",
        cocolo: "#568a46",
        flesh: "#fff3d6",
        fleshlo: "#cdb083",
        hole: "#5c463f",
        straw: "#ff7a3d",
        ink: "#1a2340",
      },
    },
  };

  const big = {
    // five in the afternoon, and every window is open
    bus: (k) =>
      r5(k.sky, 0, 0, 72, 64) +
      r5(k.low, 0, 26, 72, 24) +
      p3(k.far, "M0 12q6-8 13-3 5-8 14-4 8-5 13 3 5 0 6 6H0zM58 50V31q0-8 7-9 3-4 8-2v30z") +
      p3(k.far2, "M64 50V38q2-7 9-6v18z") +
      r5(k.road, 0, 48, 72, 16) +
      p3(k.line, "M6 59h16v2H6zM34 59h16v2H34zM62 59h10v2H62z") +
      p3(k.shade, "M0 50h64l-9 6H0z") +
      g3(
        "bus",
        p3(k.red, "M-2 10h57q6 0 7 6l3 17H-2z") +
          p3(k.hi, "M-2 10h57q4 0 6 3H-2z") +
          p3(k.cream, "M-2 34h67v12q0 2-2 2H-2z") +
          r5(k.creamlo, -2, 43, 65, 5) +
          r5(k.band, -2, 32, 66.8, 3) +
          p3(
            k.win,
            "M-2 15.5h8V30h-8zM9 15.5h14V30H9zM26 15.5h16V30H26zM45 15.5h7.5V30H45zM55 15.5h5L62.5 30H55z",
          ) +
          p3(k.seat, "M11 30v-3q0-2 2-2h4q2 0 2 2v3z") +
          p3(k.pane, "M-2 15.5h8V21h-8zM9 15.5h14V21H9zM26 27.5h16V30H26zM57 15.5h3L62.5 30h-1z") +
          p3(k.glint, "M12 15.5h4L13 21H9z") +
          g3(
            "tea",
            l3(k.bag, 1.1, "M34 18l-2.5 4M34 18l2.5 4M35 25l3.5-6") +
              p3(k.bag, "M30.5 21.5h7l1.3 5.3q.2 3-4.8 3t-4.8-3z") +
              p3(k.tea, "M30.5 24h7l.7 3q-.2 1.8-4.2 1.8t-4.2-1.8z") +
              p3(k.teahi, "M31.2 24.8h1.8l-.3 2.7h-1.8z"),
          ) +
          r5(k.rail, 26, 17, 16, 1.4) +
          p3(k.lo, "M35 48a10.5 10.5 0 0 1 21 0z") +
          c6(k.tyre, 45.5, 49, 7.5) +
          c6(k.hub, 45.5, 49, 3.5) +
          c6(k.tyre, -3, 49, 7.5) +
          p3(k.tyre, "M58 45h8.5v3.5H58z") +
          p3(k.amber, "M60 36.5h5v5h-5z") +
          r5(k.lamp, 62, 36.5, 3, 5) +
          l3(k.tyre, 1.5, "M61 13h6v6"),
      ),

    // three in the afternoon under the power lines. In the dark it is eight, and it has just stopped raining
    taxi: (k) =>
      r5(k.sky, 0, 0, 72, 64) +
      (k.day
        ? p3(k.far2, "M0 33V5h11v28zM50 33V9h9V3h13v30z") +
          p3(k.b, "M11 33V15h10v18zM52 33V8h8v25z") +
          p3(k.a, "M21 33V9h12v24zM44 33V13h8v20z") +
          p3(
            k.pane,
            "M13 18h2v4h-2zM17 18h2v4h-2zM23 13h3v4h-3zM28 13h3v4h-3zM46 16h4v4h-4zM54 11h4v4h-4zM66 12h3v4h-3zM0 18h8v9H0z",
          ) +
          r5(k.awn, 0, 16, 10, 3) +
          l3(k.pole, 0.7, "M0 4q4 2 8 0 32 8 64 0M0 7q4 2 8 0 32 8 64 0") +
          p3(k.leaflo, "M50-1q0 7 7 5 3 6 8 3 4 4 8 1V-1z") +
          p3(k.leaf, "M54-1q1 5 5 3 3 4 7 1 3 3 7 1V-1z") +
          l3(k.pole, 1.5, "M8 0v32M4 3h8")
        : p3(k.far2, "M0 33V5h11v7h9v21zM50 33V9h9V3h13v30z") +
          p3(k.far, "M11 33V15h10v-6h12v24zM44 33V13h8v-5h8v25z") +
          e3(k.glow, 38.5, 14.5, 14, 7) +
          p3(k.lit, "M3 9h3v3H3zM66 8h3v3h-3zM24 12h3v3h-3zM0 18h8v9H0z") +
          p3(k.lit2, "M15 18h3v3h-3zM66 15h3v3h-3zM0 16h10v3H0z")) +
      r5(k.walk, 0, 27, 72, 5) +
      r5(k.kerblo, 0, 32, 72, 3) +
      p3(k.kerb, "M0 32h7v3H0zM14 32h8v3h-8zM29 32h8v3h-8zM44 32h8v3h-8zM59 32h8v3h-8z") +
      r5(k.road, 0, 35, 72, 29) +
      p3(k.dash, "M-3 59l5-4h15l-4 4zM26 59l3-4h16l-2 4zM56 59l1-4h16v4z") +
      (k.day
        ? ""
        : g3(
            "reflection",
            ripples(k.refl, [
              [10, 46.5, 22, 1.8],
              [36, 46.8, 25, 1.8],
              [22, 49.5, 19, 1.5],
            ]) + ripples(k.refl2, [[31, 51.7, 11, 1.3]]),
          )) +
      g3(
        "taxi",
        at2(
          (k.day ? e3(k.contact, 37, 40.3, 32, 2.5) : e3(k.contact, 37, 42, 35, 2.8)) +
            sedan(k) +
            p3(k.hi, "M43 29h8v1.2h-8zM43 31.2h5v1.2h-5z") +
            c6(k.hi, 32.5, 30.5, 1.9) +
            c6(k.tyre, 17.5, 37, 5) +
            c6(k.metal, 17.5, 37, 2.6) +
            c6(k.tyre, 54, 37, 5) +
            c6(k.metal, 54, 37, 2.6),
          0,
          -1,
        ),
      ),

    // half past seven, before the sun is hot
    "motorbike-ride": (k) =>
      r5(k.sky, 0, 0, 72, 64) +
      r5(k.sun, 0, 13, 72, 12) +
      p3(k.far, "M0 26q8-10 18-5 8-10 20-2 8-8 18-1 8-5 16 1v9H0z") +
      p3(k.f1, "M0 27q14-3 26-1h22q12-1 24 2v36H0z") +
      p3(k.f2, "M0 32q12-3 24-3l-8 9H0zM46 28q12 0 26 4v4z") +
      p3(k.road, "M28.5 25h3.5q8 6 40 13v26H-4q18-14 26-25 6-8 6.5-14z") +
      (k.lit ? p3(k.lit, "M25 35q8-3 15-1l13 10q-18 5-37 0z") : "") +
      p3(k.sideline, "M28.3 28h1q-3 9-13 19h-2.5q11-10 14.5-19z") +
      p3(
        k.line,
        "M32.5 27.5h1.3q2 2.6 5 4.5l-1.8 1q-3-2-4.5-5.5zM41 35l3-1q5 4 11 6.5l-4 1.5q-6-3-10-7z",
      ) +
      g3(
        "bike",
        l3(k.frame, 2, "M21 56C18 51 14 49 14 31M51 56C54 51 59 49 59 31") +
          mirror(
            k,
            14.5,
            24,
            -4,
            0.36,
            p3(k.ground, "M-26 3H27C25 15 17 19-2 19C-18 19-24 15-26 3z") +
              p3(k.tower, "M-17 4V-4h7v-9h9v6h7v-4h8V4z"),
          ) +
          mirror(
            k,
            59,
            24,
            4,
            0.36,
            p3(k.ground, "M-26 1Q0-7 27 0C26 14 18 19-2 19C-19 19-25 15-26 1z"),
          ) +
          at2(
            bar(k) +
              `<path fill="none" stroke="${k.metal}" stroke-width="3" stroke-dasharray="1.5 4" d="M-12 14A13 9 0 0 1 12 14"/>`,
            36,
            50,
            0.42,
          ),
        "rotate(-5 36 60)",
      ),

    // five, home again: the shoes are off, and the lane is as long as it was
    "long-walk": (k) =>
      r5(k.sky, 0, 0, 72, 64) +
      (k.dusk ? r5(k.pad, 0, 10, 72, 10) : "") +
      p3(k.tree, "M22 20q4-11 17-9 9-9 33-8v17z") +
      r5(k.grass, 0, 19, 72, 31) +
      p3(k.treelo, "M0 50V15q15 6 30 4Q8 28 6 50z") +
      g3(
        "houses",
        p3(k.h2, "M37 14l12-1v9l-12-1z") +
          p3(k.r2, "M34 15l5-5 10-1 3 5z") +
          p3(k.h1, "M54 11l18-2v17l-18-3z") +
          p3(k.r1, "M50 14L56 4l18-3v11z") +
          l3(k.post, 1.4, "M39 21v3M47 21v3M56 23v4M62 24v4M69 25v4M59 4l-3 9M66 3v9") +
          p3(k.win, "M40 16h2v3h-2zM45 16h2v3h-2zM57 16h4v4h-4zM65 16h4v8h-4z"),
      ) +
      p3(k.path, "M33 19h3q-9 4-8 7 1 3 11 7 13 6 15 17H4q1-12 10-18 8-5 9-8 2-3 10-5z") +
      p3(k.ban, "M-2 23Q7 9 27 11l-3 2 2 2h-6l2 3h-6l1 3Q7 18-2 27z") +
      p3(k.banhi, "M-2 16Q3 2 22-2h9q-2 3-6 5l2 3h-6l1 3Q8 7-2 20z") +
      l3(k.treelo, 1, "M-2 25Q9 13 23 13") +
      r5(k.deck, 0, 49, 72, 15) +
      p3(k.seam, "M6 58h58l6 3H13zM50 49h1l2 15h-1z") +
      g3(
        "shoes",
        at2(shoe(k, k.b2, k.b2hi, k.b2lo), 21, 32, 0.88) +
          at2(
            shoe(k, k.b, k.hi, k.lo) +
              g3(
                "plaster",
                p3(k.skin, "M2 0h17q6 5 0 9H2q-6-5 0-9z") + p3(k.pad, "M7 0h7v9H7z"),
                "translate(2.5 13) rotate(-22)",
              ),
            8.5,
            38.5,
            0.88,
          ),
      ),

    // half past six, and it has not moved since six
    "traffic-jam": (k) =>
      r5(k.sky, 0, 0, 72, 64) +
      r5(k.mid, 0, 8, 72, 5) +
      r5(k.low, 0, 13, 72, 8) +
      p3(k.fly, "M0 7l72-4v4L0 12zM10 11h5v12h-5z") +
      p3(k.red, "M22 4.7h2v1.5h-2zM27 4.4h2v1.5h-2zM40 3.7h2v1.5h-2zM45 3.4h2v1.5h-2z") +
      r5(k.road, 0, 20, 72, 44) +
      at2(back(k.white, k.white, k), 20, 25, 0.45) +
      at2(back(k.y, k.y, k), 33, 25, 0.45) +
      at2(back(k.pink, k.pink, k), 6, 25, 0.45) +
      at2(coach(k), 49, 40, 0.95) +
      at2(back(k.blue, k.bluehi, k), 0, 38, 0.95) +
      at2(back(k.white, k.whitelo, k), 27, 36, 0.85) +
      at2(back(k.pink, k.pinkhi, k) + p3(k.lampy, "M7-18h6l.7 2.5H6.3z"), 47, 59, 1.4) +
      g3(
        "taxi",
        at2(
          shine(k) +
            p3(k.lampy, "M7.5-18h5l.6 2.5H6.9z") +
            p3(k.y, "M2.5-9L5-14.5q.5-1.5 2-1.5h6q1.5 0 2 1.5l2.5 5.5z") +
            p3(k.win, "M4.5-9.5l1.7-4.5h7.6l1.7 4.5z") +
            r5(k.red, 7.8, -11, 4.4, 1.5) +
            p3(k.g, "M0-6q0-3.5 3-3.5h14q3 0 3 3.5v4.5q0 1.5-1.5 1.5h-17Q0 0 0-1.5z") +
            p3(k.y, "M4.5-9.5h11l-.5 2H5z") +
            p3(k.glo, "M0-3h20v1.5Q20 0 18.5 0h-17Q0 0 0-1.5z") +
            r5(k.plate, 7.5, -6, 5, 2.2) +
            lights(k),
          4,
          61,
          2,
        ),
      ),

    // half past five, the first flight
    airport: (k) =>
      r5(k.sky, 0, 0, 72, 64) +
      r5(k.mid, 0, 16, 72, 12) +
      r5(k.low, 0, 28, 72, 14) +
      r5(k.tar, 0, 40, 72, 12) +
      g3(
        "plane",
        p3(k.fin, "M60 32L50.5 6H42l4 26z") +
          p3(k.band, "M55 18.3l-2-5.5h-10l.9 5.5z") +
          p3(k.body, "M76 27H59q-13 1-22 5 8 9 24 10h15z") +
          p3(k.bodylo, "M76 36H46q7 5 16 6h14z") +
          p3(k.finlo, "M51 33l-13-5h-5l9 6z") +
          p3(k.ink, "M60 31h2v3h-2zM64.5 31h2v3h-2zM69 31h2v3h-2z"),
      ) +
      p3(k.frame, "M0 0h72v3H0zM0 0h3v52H0zM33 0h3v52h-3zM0 49h72v3H0z") +
      r5(k.framelo, 0, 51, 72, 2) +
      r5(k.floor, 0, 53, 72, 11) +
      p3(k.floorhi, "M5 53h25l-5 11H-3zM37 53h35v11H35z") +
      p3(k.shade, "M8 58h26l-3 6H2z") +
      g3(
        "suitcase",
        l3(k.metal, 1.8, "M9 27V10M17 27V10") +
          l3(k.ink, 3.2, "M7.3 9.5h11.4") +
          p3(k.ink, "M9 56h5v4H9zM24 56h5v4h-5z") +
          p3(k.y, "M6 31q0-4 4-4h18q4 0 4 4v22q0 4-4 4H10q-4 0-4-4z") +
          p3(k.hi, "M6 31q0-4 4-4h2v30h-2q-4 0-4-4z") +
          p3(k.lo, "M16 27h2v30h-2zM22 27h2v30h-2zM28 27q4 0 4 4v22q0 4-4 4z") +
          g3(
            "cup",
            p3(k.cup, "M21 16h8.6L28.5 27h-6.4z") +
              p3(k.cuplo, "M27 16h2.6L28.5 27h-2z") +
              p3(k.sleeve, "M21.4 19.5h7.8l-.5 4.5h-6.9z") +
              p3(k.fin, "M20.2 14.5q0-1 1-1h8.2q1 0 1 1v2.3H20.2z"),
          ) +
          g3("tag", l3(k.ink, 1.2, "M13 27l-2 5") + p3(k.tag, "M9 32l4 .5-.5 7.5-4-.5z")),
      ),

    // half past nine, it is nearly here
    "island-boat": (k) =>
      r5(k.sky, 0, 0, 72, 64) +
      r5(k.sun, 0, 20, 72, 14) +
      p3(k.cloud, "M0 15q1-5 6-4 3-5 8-2 4 0 4 6zM55 9q1-4 5-3 3-4 7 0 4-1 5 3z") +
      p3(k.isle, "M44 34q3-12 12-14 8-5 18 0v15z") +
      p3(k.islelo, "M58 34q3-9 14-9v9z") +
      r5(k.sand, 46, 32.5, 26, 2.5) +
      r5(k.sea, 0, 34, 72, 30) +
      p3(k.sea2, "M0 37h12l-2 2H0zM58 39h14v2H60zM0 46h9l-2 2H0z") +
      p3(k.deep, "M0 56q18-4 36-1t36-2v11H0z") +
      g3(
        "ferry",
        r5(k.line, 32.5, 1, 1.5, 8) +
          p3(k.w, "M21 9h24l1 9H20z") +
          p3(k.wlo, "M36 9h9l1 9H36zM19 8h28v2H19z") +
          p3(k.win, "M23 11.5h5.5v4H23zM30.5 11.5h5v4h-5zM37.5 11.5H43v4h-5.5z") +
          p3(k.w, "M13 18h40l1 14H12z") +
          p3(k.wlo, "M36 18h17l1 14H36zM12 17h42v2H12z") +
          p3(k.win, "M15.5 21.5h8v5h-8zM26 21.5h6v5h-6zM34.5 21.5h6v5h-6zM43 21.5h8v5h-8z") +
          g3(
            "rucksacks",
            p3(k.mat, "M37 21h9.5v3.6H37z") +
              p3(k.matlo, "M37 23h9.5v1.6H37zM39.3 21h1.2v3.6h-1.2zM43 21h1.2v3.6H43z") +
              p3(k.v, "M36.5 27.4q0-2.8 2.8-2.8h4.9q2.8 0 2.8 2.8V35H36.5z") +
              p3(k.vlo, "M36.5 27.4q0-2.8 2.8-2.8h4.9q2.8 0 2.8 2.8v1.1H36.5z") +
              p3(k.o, "M20 25.7q0-3.3 3.3-3.3h5.4q3.3 0 3.3 3.3V35H20z") +
              p3(k.olo, "M20 25.7q0-3.3 3.3-3.3h5.4q3.3 0 3.3 3.3v1.5H20zM22 30h8v5h-8z") +
              p3(
                k.strap,
                "M22.3 22.4h1.4V29h-1.4zM28.3 22.4h1.4V29h-1.4zM38.7 24.6h1.3v5.2h-1.3zM43.6 24.6h1.3v5.2h-1.3z",
              ) +
              l3(k.strap, 1.2, "M24.3 22.4q0-2 1.7-2t1.7 2"),
          ) +
          p3(k.w, "M9 33q16 1 24.5-4Q42 34 58 33l-8 20H17z") +
          p3(k.wlo, "M33.5 29Q42 34 58 33l-8 20H33.5z") +
          p3(k.line, "M10.6 37q14 1 23-4 9 5 23 4l-1.3 3.3q-13 .7-21.7-4.3-9 5-21.7 4.3z") +
          p3(k.bot, "M15 48h37l-2 6H17z"),
      ) +
      p3(k.foam, "M4 55q6-6 13-5 8 3 16.5-2 8 5 16.5 2 7-1 13 5-14-2-29.5 0Q18 53 4 55z") +
      g3(
        "pier",
        p3(k.wood, "M52 64V53h5v11zM66 64V50h5v14z") +
          p3(k.woodhi, "M48 58h24v6H48zM51.5 51h6v3h-6zM65.5 48h6v3h-6z"),
      ),

    // six, the clouds are still asleep below
    mountains: (k) =>
      r5(k.sky, 0, 0, 72, 64) +
      r5(k.low, 0, 15, 72, 8) +
      r5(k.glow, 0, 22, 72, 8) +
      p3(k.far, "M0 30l8-6 6-9 4-2 5 2 5-4 5 3 4-3 7 9 9 5 19 3v14H0z") +
      p3(k.mist2, "M0 31q8-4 16-1 10-4 19 0 10-3 18 0 10-3 19 0v10H0z") +
      p3(k.r2, "M0 42q8-9 17-6 7 1 11 6zM44 42q8-11 28-10v12z") +
      c6(k.spark, 12, 38.5, 1.5) +
      p3(k.mist, "M0 42q7-4 14 0 8-5 18-1 9-4 17 0 10-4 23-1v22H0z") +
      p3(k.r3, "M0 57q9-9 20-7 9 1 15 8z") +
      p3(k.mist2, "M0 55q9-3 17 0 9-3 18 1v8H0z") +
      p3(k.near, "M6 64q13-10 34-11 16 0 32-4v15z") +
      p3(k.nearhi, "M16 64q9-7 25-8 8 0 12 1-8 1-14 7z") +
      g3(
        "tent",
        p3(k.lo, "M41 27q7-2 14 2 9 6 12 22l-17 5q0-18-9-29z") +
          p3(k.t, "M26 55q3-16 15-28 9 11 10 28.5-13 2-25-.5z") +
          p3(k.hi, "M41 27q9 11 10 28.5l3-1Q53 37 43.5 26.5z") +
          p3(k.door, "M33 56q2-10 8-18 5 8 5.5 18-7 .8-13.5 0z") +
          p3(k.door2, "M41 38q5 8 5.5 18l-3 .2Q43.5 46 41 38z") +
          p3(k.lo, "M33 56q2-10 8-18-5 2-9 8-2.5 5-2 9.7z"),
      ) +
      p3(k.grass, "M62 64q1-7 4-10 0 4-1 6 3-4 7-5v9z"),

    // half past eleven, the sun comes through for an hour
    waterfall: (k) =>
      r5(k.leaf, 0, 0, 72, 64) +
      (k.dusk
        ? r5(k.dusk, 0, 0, 72, 30) +
          p3(k.back, "M0 30V13q5-5 10-1 5-5 10 0 4-3 7 1v17zM44 30V14q4-5 9-2 5-5 10 0 5-3 9 1v17z")
        : p3(k.back, "M0 0h72v18q-8 6-16 2-10 5-20 0-10 5-19 0-9 4-17-2z") +
          p3(k.light, "M22 0h34q2 5-5 7-4 4-9 1-6 3-10-1-9-1-10-7z")) +
      p3(k.rockmid, "M0 52V26q3-5 10-5 3-8 12-8 4-5 11-5 11-2 16 4 8 0 9 9 7 5 4 14 5 7 4 17z") +
      p3(
        k.rock,
        "M0 44V30q4-6 9-4 4 3 3 10-6 0-12 8zM19 30q-3-10 3-15l6-3q0 8-3 12-4 2-6 6zM43 10q9 0 11 9 1 6-2 10-7-7-9-19z",
      ) +
      p3(k.rocklo, "M52 30q10 8 9 22h-6zM13 52q-1-9 4-16 3 6 2 16z") +
      p3(
        k.rockhi,
        "M0 31v-5q3-5 10-5 1-4 5-6-1 6-4 9-7 0-11 7zM46 10q5 0 6 4 6 2 6 9-4-5-8-5-3-4-4-8z",
      ) +
      g3(
        "water",
        p3(
          k.w,
          "M29 9q5-3.5 12-.5 1.5 5 .5 9 4 3 3 8 4 4 3 9 4 5 4 12v5H19q-1-5 2-9-2-6 2.5-10-.5-5 4-8 3-5 1.5-15.5zM5 30q2-2 3 0-1 6 1 11v11H4q2-8 1-22zM11 36h2v15h-2q1-8 0-15z",
        ) +
          p3(k.rockmid, "M43 52q0-7-2-12 2-9 8-13l6 3 4 22z") +
          p3(k.rock, "M41 40q2-9 8-13l5 3-6 5-3 7z") +
          p3(k.wlo, "M32 8h2q1 8-4 15 3-8 2-15zM28 25q1 6-4 11 1-6 4-11zM32 30q1 8-1 17-1-9 1-17z"),
      ) +
      r5(k.pool, 0, 51, 72, 13) +
      p3(k.poolhi, "M6 57q20-4 40 0-20 3-40 0z") +
      p3(k.mist, "M1 53q0-4 5-3 4-1 7 0 2-5 8-3 4-5 10-1 6-4 11 0 5-2 8 2 6 0 6 5-28 4-55 0z") +
      p3(k.w, "M15 53q1-3.5 5-3 3-4 8-1 4-4 9 0 5-3 8 1 5-.5 5 3-18 3-35 0z") +
      p3(k.trunk, "M65 0h7v52h-4q-3-26-3-52z") +
      (k.dusk ? p3(k.light, "M36-2h37v15q-4 4-8 0-4 4-9 0-5 2-8-3-5 1-7-4-5-1-5-8z") : "") +
      p3(k.rocklo, "M46 48h26v16H46z") +
      p3(k.rockmid, "M43 64l2-6-2-3 3-7 4-1 3 6-3 4 1 7z") +
      p3(k.rock, "M46 48l4-4 5-2 4 2 6-2 3 3 4 0v5l-4-2-5 2-9-1-5 2z") +
      g3(
        "towel",
        p3(k.c, "M48.5 45l12-.5 4.5 4q1 6 0 12.5-2 1.5-4 .5t-4 .5-4.5-.5q1-6 0-12.5z") +
          p3(k.clo, "M58 48.8h1.7q.5 6 0 12.7H58z") +
          l3(k.check, 2.2, "M52 45.3l3.8 3.5q1 6 0 13M58.2 45.1l3.8 3.5q1 6 0 13") +
          l3(k.check, 2.2, "M53 52q6 1.5 12.3 0M53 57.3q6 1.5 12.3 0") +
          l3(k.leaf, 0.7, "M53 54.6q6 1.5 12.3 0M52.8 60q6 1.5 12.3 0"),
      ),

    // half past five, one more round and then home
    park: (k) =>
      r5(k.sky, 0, 0, 72, 64) +
      r5(k.sun, 0, 24, 72, 12) +
      p3(k.city, "M36 35v-7h5v-5h6v7h4v-8h5v6h5v-4h5v5h6v6z") +
      (k.lit ? p3(k.lit, "M43 25h2v3h-2zM52.5 24h2v3h-2zM37.5 30h2v2h-2z") : "") +
      p3(k.bank, "M0 35q8-4 18-2 10-4 20 0 10-3 18 0 8-3 16 0v4H0z") +
      r5(k.lake, 0, 36, 72, 11) +
      p3(k.lakehi, "M25 38h8v2h-9zM2 40h10l-1 2H2z") +
      p3(k.grass, "M0 45q36-4 72 0v19H0z") +
      p3(k.shade, "M8 54q26-7 60-2-10 9-34 8-20 0-26-6z") +
      (k.halo
        ? l3(k.trunk, 1.6, "M68.5 47V26") + c6(k.halo, 68.5, 24, 5.5) + c6(k.lamp, 68.5, 24, 3)
        : "") +
      g3(
        "tree",
        p3(
          k.trunk,
          "M10 58q6-4 6-17-1-10-10-18l3-2q9 6 11 11 1-9 9-15l3 2q-8 7-8 21 0 14 5 18-9 3-19 0z",
        ) +
          p3(k.trunkhi, "M22 58q-2-16 1-28 2-7 7-13l2 2q-8 7-8 21 0 14 5 18z") +
          p3(k.leaflo, "M-2-2h76v18q-5 6-12 2-6 6-13 1-6 5-13 1-7 6-14 1-7 5-13 0-7 4-11-1z") +
          p3(k.leaf, "M-2-2h76v11q-7 5-13 1-7 5-14 0-7 5-14 0-7 5-13 0-7 5-12 0-6 3-10 0z") +
          p3(k.leafhi, "M10-2h22q0 5-6 5-4 4-9 1-7 0-7-6zM44-2h18q-1 5-7 5-10 1-11-5z"),
      ) +
      g3(
        "bicycle",
        p3(k.basket, "M53 34h12l-1.7 9H54.7z") +
          p3(k.baslo, "M55.7 35h1.4l.6 8h-1.4zM58.4 35h1.4v8h-1.4zM61.2 35h1.4l-.7 8h-1.4z") +
          r5(k.rim, 52, 33, 14, 2.2) +
          l3(k.tyre, 1.3, "M62 42.5l-5 8") +
          l3(k.tyre, 1.9, "M33 43a7.5 7.5 0 1 0 .1 0zM57 43a7.5 7.5 0 1 0 .1 0z") +
          l3(k.b, 2.4, "M33 50.5h11l9-11M44 50.5l-4-12.5h13M33 50.5l7.5-10M53 36l4 14.5") +
          l3(k.tyre, 1.7, "M53 37l-1-4h-4.5") +
          p3(k.seat, "M36 35h9q0 3-5 3-4 0-4-3z") +
          c6(k.tyre, 44, 50.5, 2),
      ),

    // one in the afternoon, and the coconut is still cold
    pool: (k) =>
      r5(k.water, 0, 0, 72, 64) +
      p3(k.hedge2, "M0 0h72v6H0z") +
      p3(k.hedge, "M0 0h72v2q-4 4-9 1-5 4-10 0-5 4-10 0-5 3-10 0-5 4-11 0-5 4-10 0-6 4-12-1z") +
      r5(k.edge, 0, 6, 72, 4) +
      r5(k.tile, 0, 10, 72, 3) +
      l3(
        k.hi,
        1.5,
        "M30 18q4-3 8 0t9 0M54 20q5-4 10 0t10 0M36 57q4-3.5 9 0t9 0M62 53q4-3 7 0t6 0M15 27q3-2.5 6 0t6 0",
      ) +
      e3(k.lo, 41, 47, 21, 8.5) +
      g3("ring", at2(ring(k, 22, 13, 9.74) + l3(k.pinkhi, 2, "M-17-3q4-7 15-8"), 47, 36)) +
      g3(
        "ladder",
        l3(k.metallo, 2, "M15 23V6q0-4 4-4M25 23V6q0-4 4-4") +
          l3(k.metal, 2, "M14 23V6q0-4 4-4M24 23V6q0-4 4-4M14 15h10M14 20h10"),
      ) +
      p3(k.tile, "M0 21L44 64h6L0 15z") +
      p3(k.edge, "M0 25L39 64h7L0 19z") +
      p3(k.deck, "M0 25v39h39z") +
      p3(k.wet, "M10 53h6q8 0 9 2-4 2-10 2H12z") +
      g3("coconut", at2(coconut(k), 12.5, 56, 0.78)),
  };

  const small = {
    bus: (k) =>
      r5(k.sky, 0, 0, 44, 40) +
      r5(k.low, 0, 16, 44, 16) +
      p3(k.far, "M0 7q5-6 10-2 6-5 12 0v5H0zM34 32V18q3-6 10-4v18z") +
      r5(k.road, 0, 30, 44, 10) +
      p3(k.shade, "M0 31h39l-5 5H0z") +
      g3(
        "bus",
        p3(k.red, "M-1 6h33q4 0 5 4l2 11H-1z") +
          p3(k.hi, "M-1 6h33q3 0 4.3 2H-1z") +
          p3(k.cream, "M-1 22h40v7q0 1.5-1.5 1.5H-1z") +
          r5(k.creamlo, -1, 27.5, 39, 3) +
          r5(k.band, -1, 20.8, 39.8, 2.2) +
          p3(
            k.win,
            "M-1 9.5h7.5v10H-1zM9 9.5h13v10H9zM24.5 9.5h5v10h-5zM31.5 9.5H35l1.7 10h-5.2z",
          ) +
          r5(k.pane, -1, 9.5, 7.5, 4) +
          g3(
            "tea",
            l3(k.bag, 1.2, "M15.5 10.5v3") +
              p3(k.bag, "M12.5 12.5h6l1 4.5q.2 2.3-4 2.3t-4-2.3z") +
              p3(k.tea, "M12.4 14.6h6.2l.5 2.3q-.2 1.3-3.6 1.3t-3.6-1.3z"),
          ) +
          r5(k.rail, 9, 10.3, 13, 1.3) +
          p3(k.lo, "M20 30.5a7 7 0 0 1 14 0z") +
          c6(k.tyre, 27, 31, 5) +
          c6(k.hub, 27, 31, 2.2) +
          c6(k.tyre, -1, 31, 5) +
          r5(k.amber, 35.5, 23.5, 3.5, 3.2) +
          r5(k.tyre, 35, 28.8, 5, 2.2),
      ),

    taxi: (k) =>
      r5(k.sky, 0, 0, 44, 40) +
      (k.day
        ? p3(k.far2, "M0 20V3h7v17zM37 20V2h7v18z") +
          r5(k.b, 7, 8, 7, 12) +
          r5(k.a, 31, 6, 7, 14) +
          p3(k.pane, "M9 10h3v4H9zM33 8h3v4h-3zM40 6h3v3h-3zM0 12h5v5H0z") +
          r5(k.awn, 0, 10, 7, 2) +
          l3(k.pole, 0.7, "M0 3q3 1 5 0 20 5 39 0") +
          p3(k.leaflo, "M29-1q0 5 5 4 2 4 5 2 3 3 6 1V-1z") +
          p3(k.leaf, "M32-1q0 3 3 2 2 3 5 1 2 2 5 1V-1z") +
          l3(k.pole, 1.3, "M5 0v20")
        : p3(k.far2, "M0 20V3h7v5h6v12zM31 20V6h6V2h7v18z") +
          e3(k.glow, 23.5, 9.5, 9.5, 5) +
          p3(k.lit, "M2 6h2v2.5H2zM39.5 5h2v2.5h-2zM0 12h5v5H0z") +
          p3(k.lit2, "M8.5 10h2v2.5h-2zM34 9h2v2.5h-2z")) +
      r5(k.walk, 0, 16.5, 44, 3) +
      r5(k.kerblo, 0, 19.5, 44, 2.3) +
      p3(
        k.kerb,
        "M0 19.5h5v2.3H0zM10 19.5h5v2.3h-5zM20 19.5h5v2.3h-5zM30 19.5h5v2.3h-5zM40 19.5h4v2.3h-4z",
      ) +
      r5(k.road, 0, 21.8, 44, 18.2) +
      p3(k.dash, "M-2 36l3-2.6h10L9 36zM17 36l1.5-2.6h10L27.5 36zM35 36l.5-2.6H45V36z") +
      (k.day
        ? ""
        : g3(
            "reflection",
            ripples(k.refl, [
              [7, 29, 14, 1.6],
              [23, 29.2, 15, 1.6],
            ]),
          )) +
      g3(
        "taxi",
        (k.day ? e3(k.contact, 22.5, 25.2, 19.5, 1.7) : e3(k.contact, 22.5, 26.5, 21.5, 1.9)) +
          at2(sedan(k), 0, 0.5, 0.61) +
          c6(k.tyre, 10.7, 23, 3.4) +
          c6(k.metal, 10.7, 23, 1.6) +
          c6(k.tyre, 33, 23, 3.4) +
          c6(k.metal, 33, 23, 1.6),
      ),

    "motorbike-ride": (k) =>
      r5(k.sky, 0, 0, 44, 40) +
      r5(k.sun, 0, 8, 44, 8) +
      p3(k.far, "M0 16q6-6 12-3 6-5 12-1 6-4 11 0 5-2 9 1v4H0z") +
      r5(k.f1, 0, 16, 44, 24) +
      p3(k.f2, "M0 20q8-2 14-2l-5 6H0zM28 17q9 0 16 2.5v3zM0 28l6-2-6 7z") +
      p3(k.road, "M17.3 15.5h2.4q5 4 24.3 8V40H-3q11-8.5 16-15 4-5 4.3-9.5z") +
      (k.lit ? p3(k.lit, "M15 22q5-2 9.5-1l8 6q-11 3-23 0z") : "") +
      p3(k.sideline, "M16.9 17.5h1q-2 6-8 12H7.5q7-6 9.4-12z") +
      p3(
        k.line,
        "M20.5 17.5h1.2q1 1.5 2.8 2.7l-1.8.6q-1.7-1.3-2.2-3.3zM25.5 22l2.5-.6q3 2.2 6.5 3.7l-3.3 1.6q-3.5-2-5.7-4.7z",
      ) +
      g3(
        "bike",
        l3(k.frame, 1.7, "M12.5 35C10 32 9 30 9 20M31.5 35C34 32 36 30 36 20") +
          mirror(
            k,
            9.2,
            15,
            -4,
            0.26,
            p3(k.ground, "M-26 3H27C25 15 17 19-2 19C-18 19-24 15-26 3z") +
              p3(k.tower, "M-17 4V-4h9v-9h10v6h11V4z"),
          ) +
          mirror(
            k,
            36,
            15,
            4,
            0.26,
            p3(k.ground, "M-26 1Q0-7 27 0C26 14 18 19-2 19C-19 19-25 15-26 1z"),
          ) +
          at2(bar(k), 22, 31, 0.3),
        "rotate(-5 22 38)",
      ),

    "long-walk": (k) =>
      r5(k.sky, 0, 0, 44, 40) +
      (k.dusk ? r5(k.pad, 0, 6, 44, 6) : "") +
      p3(k.tree, "M14 12q0-4 4-4 2-3 6-1 3-3 7-1 5-3 13-2v9z") +
      r5(k.grass, 0, 11.5, 44, 19) +
      p3(k.treelo, "M0 31V10l18 2Q5 17 3 31zM28 15l16 2v4l-15-4z") +
      g3(
        "houses",
        l3(k.post, 1.5, "M30 14v4M36 15v4M42 16v5") +
          p3(k.h1, "M28 7l16-1v11l-16-2z") +
          p3(k.r1, "M25 9l6-7 14-3v9z") +
          l3(k.post, 1, "M32 2l-3 6M36 1v7M41 0v7") +
          p3(k.win, "M31 10h3v3h-3zM37 10h4v6h-4z"),
      ) +
      p3(
        k.path,
        "M20 11.5h2.5q-6 2.5-5.5 4.5 1 2 7 4.5 8 4 9 10.5H2q1-7 6-11 5-3 5.5-5 1-2 6.5-3.5z",
      ) +
      g3(
        "banana",
        p3(k.ban, "M-1 15Q5 6 17 7l-2 2 1 2h-4v2h-4Q4 13-1 18z") +
          p3(k.banhi, "M-1 10Q3 1 14-1h6q-2 3-5 4v2h-4Q5 6-1 13z") +
          l3(k.treelo, 0.9, "M-1 16Q5 9 14 8.5M-1 11Q5 3 15 1"),
      ) +
      r5(k.deck, 0, 29.5, 44, 10.5) +
      p3(k.seam, "M4 36.5h25l3 2H8z") +
      l3(k.seam, 0.6, "M21 29.5L20 40M36 29.5l3 11") +
      g3(
        "shoes",
        at2(shoeS(k, k.b2, k.b2hi, k.b2lo), 12.5, 19, 0.84) +
          at2(
            shoeS(k, k.b, k.hi, k.lo) +
              p3(k.skin, "M.8 9.8L12.3 4.4q2.4 2.7 2.2 5.2L3 15q-2.6-1.8-2.2-5.2z") +
              p3(k.pad, "M5.3 7.7l4-1.9q1.6 2.6 1.8 5.2l-4 1.9q-1.7-2.3-1.8-5.2z"),
            5,
            23,
            0.84,
          ),
      ),

    "traffic-jam": (k) =>
      r5(k.sky, 0, 0, 44, 40) +
      r5(k.mid, 0, 4, 44, 3) +
      r5(k.low, 0, 7, 44, 6) +
      p3(k.fly, "M0 4l44-2v2.5L0 7zM5 6h3v8H5z") +
      r5(k.road, 0, 12, 44, 28) +
      at2(coach(k), 30, 26, 0.66) +
      at2(back(k.blue, k.bluehi, k), 0, 23, 0.65) +
      at2(back(k.white, k.whitelo, k), 16, 21.5, 0.6) +
      at2(back(k.pink, k.pinkhi, k) + p3(k.lampy, "M7-18h6l.7 2.5H6.3z"), 28.5, 37, 0.95) +
      g3(
        "taxi",
        at2(
          shine(k) +
            p3(k.lampy, "M7.5-18h5l.6 2.5H6.9z") +
            p3(k.y, "M2.5-9L5-14.5q.5-1.5 2-1.5h6q1.5 0 2 1.5l2.5 5.5z") +
            p3(k.win, "M4.5-9.5l1.7-4.5h7.6l1.7 4.5z") +
            r5(k.red, 7.8, -11, 4.4, 1.5) +
            p3(k.g, "M0-6q0-3.5 3-3.5h14q3 0 3 3.5v4.5q0 1.5-1.5 1.5h-17Q0 0 0-1.5z") +
            p3(k.y, "M4.5-9.5h11l-.5 2H5z") +
            r5(k.plate, 7.5, -5.8, 5, 2.4) +
            lights(k),
          2.5,
          37.5,
          1.25,
        ),
      ),

    airport: (k) =>
      r5(k.sky, 0, 0, 44, 40) +
      r5(k.mid, 0, 9, 44, 8) +
      r5(k.low, 0, 17, 44, 9) +
      r5(k.tar, 0, 25, 44, 8) +
      g3(
        "plane",
        p3(k.fin, "M37 20L31 3.5h-5.5l2.5 16.5z") +
          p3(k.band, "M34.2 12l-1.5-4h-6.5l.6 4z") +
          p3(k.body, "M46 17H37q-8 .5-14 3 5 6 15 6.5h8z") +
          p3(k.finlo, "M31 21l-8-3.5h-3l5 4z") +
          p3(k.ink, "M38 19.5h1.5v2H38zM41.5 19.5H43v2h-1.5z"),
      ) +
      p3(k.frame, "M0 0h44v2H0zM20.3 0h2v32h-2zM0 30.5h44V33H0z") +
      r5(k.floor, 0, 33, 44, 7) +
      p3(k.floorhi, "M24 33h20v7H23z") +
      p3(k.shade, "M5 36h16l-2 4H2z") +
      g3(
        "suitcase",
        l3(k.metal, 1.5, "M5.7 17V6.5M10.5 17V6.5") +
          l3(k.ink, 2.2, "M4.5 6h7.2") +
          p3(k.ink, "M5.5 35h3.5v3H5.5zM14 35h3.5v3H14z") +
          p3(k.y, "M3.5 20q0-3 3-3h10q3 0 3 3v12.5q0 3-3 3h-10q-3 0-3-3z") +
          p3(k.lo, "M8.7 17h1.6v18.5H8.7zM12.7 17h1.6v18.5h-1.6zM16.5 17q3 0 3 3v12.5q0 3-3 3z") +
          g3(
            "cup",
            p3(k.cup, "M13 9.5h5.8L18 17h-4.2z") +
              p3(k.sleeve, "M13.2 12h5.3l-.3 3h-4.6z") +
              r5(k.fin, 12.5, 8, 6.8, 2),
          ),
      ),

    "island-boat": (k) =>
      r5(k.sky, 0, 0, 44, 40) +
      p3(k.isle, "M28 21q2-7 8-8 5-3 9 0v8z") +
      r5(k.sand, 29, 20, 15, 2) +
      r5(k.sea, 0, 21, 44, 19) +
      p3(k.deep, "M0 35q11-2.5 22-.5t22-1V40H0z") +
      g3(
        "ferry",
        p3(k.w, "M13 4h15l.7 6H12.3z") +
          p3(k.wlo, "M21 4h7l.7 6H21z") +
          p3(k.win, "M14.5 5.5h5v3h-5zM21.5 5.5h5v3h-5z") +
          p3(k.w, "M8 10h25l.6 10H7.4z") +
          p3(k.wlo, "M21 10h12l.6 10H21z") +
          g3(
            "rucksacks",
            p3(k.v, "M22.3 16.5q0-2 2-2h3.1q2 0 2 2v5h-7.1z") +
              p3(k.vlo, "M22.3 16.5q0-2 2-2h3.1q2 0 2 2v.9h-7.1z") +
              p3(k.o, "M11.3 15.2q0-2.6 2.6-2.6h3.2q2.6 0 2.6 2.6v6.3h-8.4z") +
              p3(k.olo, "M11.3 15.2q0-2.6 2.6-2.6h3.2q2.6 0 2.6 2.6v1h-8.4z") +
              p3(
                k.strap,
                "M12.8 12.8h1.3v5h-1.3zM16.9 12.8h1.3v5h-1.3zM23.5 14.6h1.2v4h-1.2zM27 14.6h1.2v4H27z",
              ),
          ) +
          p3(k.w, "M5.5 20.5q10 .5 15-2.5 5 3 15 2.5L31 34H10z") +
          p3(k.wlo, "M20.5 18q5 3 15 2.5L31 34H20.5z") +
          p3(k.line, "M6.5 23.5q9 .5 14-2.7 5 3.2 14 2.7l-.8 2.5q-8.5.3-13.2-2.7-4.7 3-13.2 2.7z") +
          p3(k.bot, "M9.2 31h22.6l-1 3.5H10.2z"),
      ) +
      p3(k.foam, "M2 35.5q4-4 8.5-3.5 5 2 10-1 5 3 10 1 4.5-.5 8.5 3.5-18-2-37 0z"),

    mountains: (k) =>
      r5(k.sky, 0, 0, 44, 40) +
      r5(k.low, 0, 9, 44, 5) +
      r5(k.glow, 0, 13, 44, 6) +
      p3(k.far, "M0 19l5-4 4-6 3-1 3 1 3-3 4 2 2-2 5 6 6 3 9 2v8H0z") +
      p3(k.mist2, "M0 20q5-3 10-1 6-2 12 0 6-2 11 0 6-2 11 0v8H0z") +
      p3(k.r2, "M0 27q6-5 11-4 5 1 7 4z") +
      c6(k.spark, 6, 24.5, 1.3) +
      p3(k.mist, "M0 27q5-3 10 0 5-3 11-.5 6-2.5 23 0V40H0z") +
      p3(k.near, "M2 40q8-7 22-7 10 0 20-3v10z") +
      g3(
        "tent",
        p3(k.lo, "M24 15.5q4-1.5 8.5 1 6 4 8.5 14.5l-11 4q0-12-6-19.5z") +
          p3(k.t, "M14.5 34q2-10.5 9.5-18.5 6.5 7 7 19-8.5 1-16.5-.5z") +
          p3(k.hi, "M24 15.5q6.5 7 7 19l2-.5q-.5-12-7.5-19z") +
          p3(k.door, "M19 35q1-6.5 5-12 3.5 5.5 3.8 12-5 .5-8.8 0z") +
          p3(k.lo, "M19 35q1-6.5 5-12-3.5 1.5-6 5.5-1.5 3-1.2 6.3z"),
      ),

    waterfall: (k) =>
      r5(k.leaf, 0, 0, 44, 40) +
      (k.dusk
        ? r5(k.dusk, 0, 0, 44, 20) +
          p3(
            k.back,
            "M0 20V9q3-3.5 6.5-1 3-3.5 6 0 3-2 5 1v11zM27 20V9q3-3.5 5.5-1 3-3.5 6 0 3-2 5.5.5V20z",
          )
        : p3(k.back, "M0 0h44v11q-6 4-11 1-6 3-12 0-6 3-11 0-5 3-10-1z") +
          p3(k.light, "M13 0h21q1 4-4 4.5-2.5 3-6 1Q14 6 13 0z")) +
      p3(
        k.rockmid,
        "M0 33V16q2-3 6-3 2-5 7.5-5 2.5-3 7-3 7-1.3 10 2.5 5 0 5.5 5.5 4 3 2.5 8.5 3 4.5 2.5 11.5z",
      ) +
      p3(
        k.rock,
        "M0 27v-9q3-3.5 6-2 2.3 2 1.7 6Q4 22 0 27zM12 18.5q-2-6 2-9l3.7-2q0 5-2 7.5-2.5 1.2-3.7 3.5zM26.5 6q5.5.3 6.7 5.7.6 3.5-1.2 6-4.5-4.2-5.5-11.7z",
      ) +
      p3(k.rocklo, "M30 16.5q3 1.3 5 5.5 3 4.5 2.5 10H32q0-8-2-15.5z") +
      p3(
        k.rockhi,
        "M0 19v-3q2-3 6-3 .7-2.5 3-3.7-.5 3.7-2.3 5.5Q2.5 14.8 0 19zM28.5 6q3 .3 3.7 2.8 3.7 1 3.6 5.5-2.5-3-5-3-1.7-2.5-2.3-5.3z",
      ) +
      g3(
        "water",
        p3(
          k.w,
          "M17.7 5.5q3-2.2 7.5-.3 1 3 .3 5.7 2.5 2 1.9 5 2.5 2.5 1.9 5.7 2.4 3 2.4 7.5v3.5H11.5q-.6-3.2 1.3-5.7-1.3-3.7 1.5-6.3-.3-3 2.5-5 1.9-3.2.9-10.1zM2.5 18.5q1-1 2 0v14H2q1-5 .5-14z",
        ) +
          p3(k.rockmid, "M26 32q0-4-1-7 1-6 5-9l4 2 2 14z") +
          p3(k.rock, "M25 25q1-6 5-9l3 2-4 3-2 5z") +
          p3(
            k.wlo,
            "M19.5 5H21q0 5-3 10 2-5 1.5-10zM17 15q0 5-2 9 0-5 2-9zM20 19q1 5-1 10-1-5 1-10z",
          ),
      ) +
      r5(k.pool, 0, 32.5, 44, 7.5) +
      p3(k.poolhi, "M4 36.8q12-2.5 23 0-11 2.5-23 0z") +
      p3(
        k.mist,
        "M0 34.5v-3q3-1 7 0 1.5-3 5-2 3-3 6.5-.5 4-2.5 7 0 3.5-1.5 5 1.5 4 0 4 4-17 2-34.5 0z",
      ) +
      p3(k.w, "M9 34q1-2 3-2 2-2.5 5-.5 3-2.5 6 0 3-1.5 5 1 3.5-.5 3.5 1.5-11 2-22.5 0z") +
      p3(k.trunk, "M40 0h4v32h-2q-2-16-2-32z") +
      (k.dusk
        ? p3(
            k.light,
            "M23-1h22v9.5q-2.5 2.5-5 0-2.5 2.5-5.5 0-3 1-4.5-2-3.5.5-4.5-2.5-2.5-1-2.5-5z",
          )
        : "") +
      p3(k.rocklo, "M23 40l1-5 1-6 5-3 14 3v11z") +
      p3(k.rockmid, "M23 40l2-4-2-2 2-5 3 0 1 4-1 7z") +
      p3(k.rock, "M25 29l3-3 3-1 3 1 4-1 2 2 4 1v3l-3-1-3 1-6-1-3 2z") +
      g3(
        "towel",
        p3(k.c, "M26 27.5l9-.5 3.5 2.5q.7 4 0 8.5-1.5 1-3 .3t-3 .2-3.5-.3q.7-4 0-8.5z") +
          l3(k.check, 1.9, "M29 27.7l2.8 2.1q.7 4 0 9M33.4 27.4l2.6 2.1q.7 4 0 9") +
          l3(k.check, 2, "M29.3 34q4.5 1 9.5 0"),
      ),

    park: (k) =>
      r5(k.sky, 0, 0, 44, 40) +
      r5(k.sun, 0, 14, 44, 8) +
      p3(k.city, "M21 21v-3h3v-4h4v5h3v-6h4v4h4v-3h5v7z") +
      (k.lit ? p3(k.lit, "M25.3 15.5h1.5v2h-1.5zM32.3 15h1.5v2h-1.5z") : "") +
      p3(k.bank, "M0 21q6-3 12-1 6-2 12 0 6-2 10 0 5-2 10 0v3H0z") +
      r5(k.lake, 0, 22, 44, 7) +
      p3(k.lakehi, "M15 24.5h6l-1 1.6h-6z") +
      p3(k.grass, "M0 28q22-3 44 0v12H0z") +
      p3(k.shade, "M4 34q17-5 38-1-8 5-21 5-13 0-17-4z") +
      (k.halo ? c6(k.halo, 41, 15, 4) + c6(k.lamp, 41, 15, 2) : "") +
      g3(
        "tree",
        p3(
          k.trunk,
          "M5 37q4-3 4-11-1-7-6-11l2-1.5q5.5 4 7 7 .5-5.5 5-9.5l2 1.5q-5 4-5 13 0 9 3 11.5-6 2-12 0z",
        ) +
          p3(
            k.leaflo,
            "M-1-1h46v10.5q-4 4-8 1-4 4-8.5.5-4 3.5-8 .5-4.5 4-9 .5-4 3-7.5 0-3 2-5-.5z",
          ) +
          p3(k.leaf, "M-1-1h46v6q-4 3.5-8 .5-4 3-8.5 0-4 3-8.5 0-4 3-8 0-4 3-7.5 0-3 2-5.5 0z"),
      ) +
      g3(
        "bicycle",
        p3(k.basket, "M32.5 21h8l-1.2 6H33.7z") +
          p3(k.baslo, "M34.7 22h1.3l.4 5h-1.3zM37.3 22h1.3l-.4 5h-1.3z") +
          r5(k.rim, 31.7, 20, 9.6, 1.8) +
          l3(k.tyre, 1.2, "M39 26.5l-4 5") +
          l3(k.tyre, 1.6, "M19.5 26.5a5 5 0 1 0 .1 0zM35 26.5a5 5 0 1 0 .1 0z") +
          l3(k.b, 1.8, "M19.5 31.5h7.5l5.5-7.5M27 31.5l-3-8.5h8.5M19.5 31.5l5-7M32.5 21.5l2.5 10") +
          l3(k.tyre, 1.4, "M32.5 22.5v-2.8H30") +
          p3(k.seat, "M21 20.5h6.5q0 2.5-3.5 2.5-3 0-3-2.5z"),
      ),

    pool: (k) =>
      r5(k.water, 0, 0, 44, 40) +
      r5(k.hedge, 0, 0, 44, 4) +
      r5(k.edge, 0, 4, 44, 2.8) +
      r5(k.tile, 0, 6.8, 44, 2) +
      l3(k.hi, 1.3, "M17 13q3-2.5 5 0t6 0M34 12q3-2.5 5 0t6 0M33 37q3-2.5 5 0t6 0") +
      e3(k.lo, 25, 31, 13, 5) +
      g3("ring", at2(ring(k, 14, 8.5, 7.66), 29, 23.5)) +
      g3("ladder", l3(k.metal, 1.7, "M9 15V4.5Q9 2 11.5 2M15.5 15V4.5Q15.5 2 18 2M9 11.5h6.5")) +
      p3(k.tile, "M0 13.5L26.5 40H31L0 9z") +
      p3(k.edge, "M0 16L24 40h4.5L0 11.5z") +
      p3(k.deck, "M0 16v24h24z") +
      p3(k.wet, "M6 35h7q5 0 6 1.5-3 1.5-8 1.5H8z") +
      g3("coconut", at2(coconut(k), 8.5, 37, 0.56)),
  };

  PARTS[PARTS.length] = {
    names: Object.keys(big),
    draw: ({ name, theme, width }) =>
      width < 60
        ? `<svg viewBox="0 0 44 40">${small[name](P[theme][KEY[name]])}</svg>`
        : `<svg viewBox="0 0 72 64">${big[name](P[theme][KEY[name]])}</svg>`,
  };
  const KEY = {
    bus: "bus",
    taxi: "taxi",
    "motorbike-ride": "moto",
    "long-walk": "walk",
    "traffic-jam": "jam",
    airport: "airport",
    "island-boat": "boat",
    mountains: "hills",
    waterfall: "fall",
    park: "park",
    pool: "pool",
  };
})();
const n14 = (v) => +v.toFixed(1);
const p4 = (f, d) => `<path fill="${f}" d="${d}"/>`;
const c7 = (f, x, y, q) => `<circle fill="${f}" cx="${x}" cy="${y}" r="${q}"/>`;
const e4 = (f, x, y, a, b) => `<ellipse fill="${f}" cx="${x}" cy="${y}" rx="${a}" ry="${b}"/>`;
const l4 = (f, w, d) => `<path fill="none" stroke="${f}" stroke-width="${w}" d="${d}"/>`;
const g4 = (part, s, t) => `<g data-part="${part}"${t ? ` transform="${t}"` : ""}>${s}</g>`;
const r6 = (f, x, y, w, h) => p4(f, `M${x} ${y}h${w}v${h}h${-w}z`);
const dots4 = (f, q, xy) => xy.map(([x, y]) => c7(f, x, y, q)).join("");
// Rising steam: a flat wave that ends in a point at both ends. w: how far it swings, b: how thick it is.
const steam = (f, x, y, h, w, b) =>
  p4(
    f,
    `M${x} ${y}Q${x - w} ${n14(y - h / 4)} ${x} ${n14(y - h / 2)}T${x} ${y - h}Q${n14(x + w + b * 1.5)} ${n14(y - h * 0.75)} ${x + b} ${n14(y - h / 2)}T${x} ${y}z`,
  );
// The dark squares of a checked floor whose lines run to the point (vx, vy). ys: the edges of its rows. w: a square at the front edge.
const checks = (f, vx, vy, w, ys) => {
  const end = ys.at(-1),
    at = (i, y) => n14(vx + (i * w * (y - vy)) / (end - vy));
  let d = "";
  for (let j = 0; j + 1 < ys.length; j++)
    for (let i = -9; i < 9; i++)
      if ((i + j) % 2 === 0 && at(i + 1, ys[j + 1]) > 0 && at(i, ys[j + 1]) < vx * 2)
        d += `M${at(i, ys[j])} ${ys[j]}H${at(i + 1, ys[j])}L${at(i + 1, ys[j + 1])} ${ys[j + 1]}H${at(i, ys[j + 1])}z`;
  return p4(f, d);
};
// Leaves of basil, each [x, y, turn], 11 long and with a light and a dark half.
const basil = (k, leaves, q) =>
  leaves
    .map(
      ([x, y, a]) =>
        `<g transform="translate(${x} ${y}) rotate(${a})${q ? ` scale(${q})` : ""}">` +
        p4(k.leafhi, "M-5 0Q-1-5 6 0z") +
        p4(k.leaf, "M-5 0Q-1 5 6 0z") +
        "</g>",
    )
    .join("");
// A row of gas flames that stand on y, h high, each with its light core.
const gas = (k, xs, y, h) =>
  p4(
    k.flame,
    xs
      .map(
        (x) =>
          `M${x} ${y}q${n14(-h * 0.6)}-${n14(h * 0.4)} 0-${h} ${n14(h * 0.6)} ${n14(h * 0.6)} 0 ${h}z`,
      )
      .join(""),
  ) +
  p4(
    k.core,
    xs
      .map(
        (x) =>
          `M${x} ${y}q-${n14(h * 0.28)}-${n14(h * 0.2)} 0-${n14(h * 0.45)} ${n14(h * 0.28)} ${n14(h * 0.25)} 0 ${n14(h * 0.45)}z`,
      )
      .join(""),
  );
// A thin slice of pork with its stripe of fat, 12 wide.
const slice = (a, b, x, y, t, s = "") =>
  `<g transform="translate(${x} ${y}) rotate(${t})${s}">` +
  p4(a, "M-6-2.500q3-2 6 0t6 0v5q-3 2-6 0t-6 0z") +
  p4(b, "M-6-1q3-2 6 0t6 0v1.600q-3 2-6 0t-6 0z") +
  "</g>";
// Herbs in cotton, tied with a cord: the cord ends at 0 0, the ball hangs below it and the handle stands above. 32 wide.
const compress = (k) =>
  p4(k.cloth, "M-4-1H4Q7 4 12 8 18 13 16 21 13 31 0 31T-16 21Q-18 13-12 8-7 4-4-1z") +
  p4(k.clothlo, "M4-1Q7 4 12 8 18 13 16 21 13 31 0 31-6 31-10 28.500 6 28 9 18 10 8 2-1z") +
  l4(k.fold, 1.3, "M-3 1Q-9 9-11.500 19M-1 1Q-3 12-2 23M2 1Q9 9 9.500 20") +
  p4(k.cloth, "M-4.500-13Q-8-19-3.500-20 0-23 3.500-20 8-19 4.500-13z") +
  p4(k.clothlo, "M1-13Q3-17 2-21L3.500-20Q8-19 4.500-13z") +
  r6(k.cord, -4.5, -14, 9, 14) +
  p4(
    k.cordlo,
    "M-4.500-11l9-1.500v1.500l-9 1.500zM-4.500-7l9-1.500v1.500l-9 1.500zM-4.500-3l9-1.500V-3l-9 1.500z",
  );
// A thick plate on a bar, seen a little from its left: the edge behind, the face with its groove, the light on it, and the end of the bar that looks out.
// a, b: half its width and height, d: how thick it is.
const plate = (k, x, y, a, b, d) => {
  const w = n14(a * 0.62),
    h = n14(b * 0.11);
  return (
    e4(k.ylo, x + d, y, a, b) +
    r6(k.ylo, x, y - b, d, b * 2) +
    e4(k.y, x, y, a, b) +
    e4(k.ylo, x, y, n14(a * 0.7), n14(b * 0.7)) +
    e4(k.y, n14(x + a * 0.05), n14(y + b * 0.02), n14(a * 0.62), n14(b * 0.62)) +
    p4(
      k.yhi,
      `M${n14(x - a * 0.9)} ${y}Q${n14(x - a * 0.9)} ${n14(y - b * 0.88)} ${n14(x + a * 0.1)} ${n14(y - b * 0.9)} ${n14(x - a * 0.68)} ${n14(y - b * 0.7)} ${n14(x - a * 0.76)} ${y}z`,
    ) +
    e4(k.hub, x, y, n14(a * 0.34), n14(b * 0.3)) +
    r6(k.rod, n14(x - w), n14(y - h), w, n14(h * 2)) +
    r6(k.rodlo, n14(x - w), n14(y + h * 0.3), w, n14(h * 0.7)) +
    e4(k.rodhi, n14(x - w), y, n14(a * 0.09 + 0.4), h)
  );
};
// The hour: errands, food, body and a day in bed. Dark is the same place, later in the evening.
(() => {
  const P = {
    light: {
      mall: {
        wall: "#ece8fb",
        sky: "#fff3c4",
        skylo: "#fffbe6",
        far: "#cdc1f0",
        far2: "#b5a5e6",
        lit: "#ffe3a0",
        glass: "#d3edf1",
        dark: "#35507a",
        step: "#f6f8fc",
        riser: "#aab6d2",
        edge: "#ffd34f",
        base: "#8f7fd0",
        baselo: "#8573c8",
        a: "#ffc738",
        ahi: "#ffdd7c",
        alo: "#e59f2c",
        b: "#3fb0ac",
        blo: "#2b8d90",
        c: "#f48fa0",
        clo: "#d96c84",
        string: "#fffdf2",
        plant: "#62b391",
        groove: "#8f9dc0",
      },
      store: {
        sky: "#2b5f9a",
        far: "#244f86",
        lit: "#ffe08a",
        pole: "#173a68",
        wall: "#3c76b0",
        sign: "#fffdf2",
        band: "#8fd9dc",
        band2: "#a794ea",
        in: "#fff6cf",
        back: "#ffe9a4",
        shelf: "#9fc6d4",
        a: "#f07a5f",
        b: "#4fb2b4",
        d: "#ffc738",
        v: "#8d84c4",
        frame: "#35507a",
        glass: "#e3f5f1",
        walk: "#4a80b2",
        spill: "#f4edc0",
        kerb: "#8fb2cc",
        cat: "#f0954a",
        catlo: "#cf6f35",
        cathi: "#fbe3c0",
        cold: "#d2f0f4",
        lid: "#ffffff",
      },
      parcel: {
        sky: "#cdeef0",
        tree: "#8ccf93",
        tree2: "#62b383",
        bar: "#3f93cf",
        barhi: "#68b2e2",
        barlo: "#2c77b0",
        wall: "#fff4dc",
        wallhi: "#fffdf2",
        walllo: "#e3cfa9",
        shade: "#d3b98e",
        top: "#f0c48c",
        box: "#dba066",
        boxlo: "#b87a48",
        tape: "#fbe9bd",
        tapelo: "#e0bf87",
        t2: "#f07a5f",
        t2lo: "#d65d49",
        label: "#ffffff",
        ink: "#8fa6ba",
        fl: "#f2679a",
        flhi: "#ff9dbd",
        dark: "#35507a",
      },
      barber: {
        wall: "#a5dfcc",
        light: "#cdf1de",
        frame: "#e9a765",
        framelo: "#c98348",
        glass: "#e6f8f8",
        glass2: "#bfe6ea",
        shelf: "#fffdf2",
        b1: "#4fb2b4",
        b2: "#ffc738",
        b3: "#8d84c4",
        floor: "#fffdf2",
        check: "#5fb7a8",
        shade: "#3f9a90",
        s: "#dd5a52",
        shi: "#f58a78",
        slo: "#b9424a",
        enamel: "#fffdf4",
        enamello: "#c9d9dc",
        chrome: "#9db1c2",
        dark: "#35507a",
        hair: "#6f5560",
      },
      wok: {
        tile: "#ffd45c",
        tilehi: "#ffe694",
        line: "#f4bf45",
        sill: "#e9edf0",
        sillo: "#b9c7d2",
        wok: "#41597c",
        woklo: "#2b3f60",
        wokhi: "#6f8aab",
        rim: "#a9bbc8",
        inner: "#334b6e",
        flame: "#35a9e0",
        core: "#c4f0fa",
        ring: "#22344f",
        m: "#c27a4c",
        mhi: "#e5a46f",
        steel: "#dfe9ee",
        steello: "#a9bbc8",
        wood: "#d28a52",
        steam: "#fff8dc",
        pot: "#8fa3ae",
        potlo: "#6f8592",
        cu: "#62b06a",
        cuhi: "#95d487",
        flesh: "#eaf6cc",
        seed: "#bfe09a",
        board: "#efc28a",
        boardhi: "#fbdcae",
        boardlo: "#c98f58",
        leafhi: "#a9d977",
        leaf: "#5fa63a",
        leaflo: "#3f8440",
        hot: "#e8553f",
      },
      grill: {
        wall: "#dd7f62",
        brick: "#cc6a50",
        smoke: "#eeb7a0",
        smoke2: "#f8d6c1",
        smoke3: "#fff0e0",
        steel: "#a5bcc6",
        steello: "#7795a5",
        steelhi: "#d5e3e6",
        coal: "#3a3350",
        glow: "#ff8f3c",
        glow2: "#ffd26e",
        m: "#c0682f",
        mhi: "#eda452",
        mlo: "#8a4230",
        burn: "#5a2c38",
        stick: "#fbe5b4",
        wire: "#5c5670",
      },
      pan: {
        table: "#7a4468",
        tablehi: "#935a7e",
        shade: "#5f3353",
        rim: "#aebfcc",
        rimlo: "#7f95a8",
        dome: "#d3dee6",
        domehi: "#f8fbfd",
        domelo: "#9db1c2",
        slit: "#566c84",
        broth: "#fdebb8",
        clay: "#dd7440",
        claylo: "#ab4f35",
        glow: "#ffd26e",
        plate: "#fffdf2",
        platelo: "#d9cbe2",
        pork: "#f79c98",
        porkhi: "#ffd3ca",
        cook: "#b5683c",
        cookhi: "#e9b27a",
        g: "#7dbb5a",
        ghi: "#b6da85",
        dip: "#e5623f",
        pink: "#f79db0",
        pinkhi: "#ffc6cf",
        pinklo: "#dc7a93",
        rice: "#fffaea",
        wood: "#f4cf96",
        stick2: "#6fcabb",
        tong: "#c6d3dd",
        tonglo: "#8ba0b2",
      },
      gym: {
        wall: "#a9c3d6",
        wall2: "#bcd1e0",
        frame: "#f4f8fa",
        sky: "#ffe28e",
        skylo: "#fff2c0",
        tree: "#a9cf94",
        floor: "#7697b0",
        spill: "#f0dda0",
        shade: "#587b97",
        y: "#ffc738",
        yhi: "#ffe08a",
        ylo: "#dd962f",
        n: "#35507a",
        nhi: "#6489b0",
        rod: "#7f97ad",
        rodlo: "#566f8a",
        pad: "#4fa3a6",
        padlo: "#37797f",
        t: "#ffffff",
        tlo: "#cfdeea",
        s: "#f07a5f",
        padhi: "#7cc4c1",
        rk: "#35507a",
        rkhi: "#4d6d99",
        hub: "#35507a",
        rodhi: "#c3d2df",
      },
      ring: {
        wall: "#7ec3e8",
        light: "#b4e0f2",
        far: "#5fabd8",
        mat: "#2f86c0",
        mathi: "#4b9fd4",
        rope: "#fffdf2",
        ropelo: "#cfdfe8",
        rope2: "#fffdf2",
        r: "#e0523f",
        hi: "#f67c62",
        lo: "#bd3d3b",
        in: "#85263a",
        lace: "#fbf1d6",
        tape: "#f6cda6",
        tapein: "#e0a984",
        s: "#ffc738",
        shi: "#ffe796",
        slo: "#e09c2c",
        trim: "#ffffff",
        trim2: "#8d7bd8",
        lacelo: "#d8c195",
        cast: "#2572a8",
      },
      massage: {
        wall: "#3f9a9b",
        glow: "#79c2ae",
        glow2: "#c5e5bd",
        lamp: "#ffe7a8",
        lamphi: "#fffbe6",
        cap: "#2d4f74",
        tray: "#c98350",
        trayhi: "#e5a66c",
        traylo: "#9a5a3e",
        cloth: "#fff6e0",
        clothlo: "#e8d3ab",
        fold: "#cfb283",
        cord: "#e0904e",
        cordlo: "#b5643a",
        towel: "#f7a98c",
        towelhi: "#ffcdb5",
        towello: "#d98168",
        petal: "#ffffff",
        heart: "#ffc738",
        leaf: "#62b391",
        shade: "#8a4f3a",
        towel2: "#fff0dc",
        towel2lo: "#dcc6a4",
      },
      ill: {
        cur: "#dccff6",
        cur2: "#c9b9ee",
        sun: "#fff0bf",
        sunhi: "#fffbe6",
        table: "#f2c793",
        tablelo: "#cf9565",
        bowl: "#f79db0",
        bowlhi: "#ffc6cf",
        bowllo: "#dc7a93",
        rice: "#fffaea",
        ricelo: "#f1e2bf",
        yolk: "#ffb92e",
        g: "#7dbb5a",
        steel: "#dfe9ee",
        bl: "#a48fdc",
        blhi: "#c4b5ee",
        bllo: "#8a74c6",
        warm: "#d9c3e0",
        tube: "#ffffff",
        tubelo: "#d3dcee",
        col: "#f07a5f",
        ink: "#35507a",
        steam: "#fffdf4",
        cap: "#3f9f8f",
        mark: "#8c9cc8",
      },
    },
    dark: {
      mall: {
        wall: "#3a2f6e",
        sky: "#22487f",
        skylo: "#2f5c97",
        far: "#51448e",
        far2: "#6555a8",
        lit: "#ffd877",
        glass: "#4b6a9c",
        dark: "#151f3f",
        step: "#c9d2e6",
        riser: "#6f7fa8",
        edge: "#ffdc70",
        base: "#5a4aa0",
        baselo: "#47398a",
        a: "#ffd33a",
        ahi: "#ffe98a",
        alo: "#cf7f3a",
        b: "#3c9fa0",
        blo: "#27777f",
        c: "#e97f93",
        clo: "#bb5672",
        string: "#fff3d6",
        plant: "#3a8a72",
        groove: "#586894",
      },
      store: {
        sky: "#14305e",
        far: "#0f2650",
        lit: "#ffd877",
        pole: "#0a1a3a",
        wall: "#234f86",
        sign: "#fff8e0",
        band: "#6cc6cf",
        band2: "#8f7ad6",
        in: "#ffefb8",
        back: "#ffdf8c",
        shelf: "#86b3c4",
        a: "#ee765b",
        b: "#3c9fa0",
        d: "#ffd33a",
        v: "#8579c4",
        frame: "#1c2f58",
        glass: "#d5ece6",
        walk: "#26508a",
        spill: "#d9cf9a",
        kerb: "#5b82ac",
        cat: "#e6873f",
        catlo: "#b85d32",
        cathi: "#f7d9b0",
        cold: "#a9dbe2",
        lid: "#fff8e0",
      },
      parcel: {
        sky: "#e5895e",
        tree: "#4f7d58",
        tree2: "#37624d",
        bar: "#235f92",
        barhi: "#3a7cb0",
        barlo: "#184a78",
        wall: "#b79f9a",
        wallhi: "#e0c8b0",
        walllo: "#8a7480",
        shade: "#6c5a70",
        top: "#e6b377",
        box: "#c98b55",
        boxlo: "#965f40",
        tape: "#f5dfae",
        tapelo: "#c9a26e",
        t2: "#ee765b",
        t2lo: "#b94c46",
        label: "#fff7e6",
        ink: "#8195b0",
        fl: "#d95587",
        flhi: "#f58bac",
        dark: "#1c2f58",
      },
      barber: {
        wall: "#1f5f62",
        light: "#3c8379",
        frame: "#c98348",
        framelo: "#935a38",
        glass: "#a9d9d2",
        glass2: "#6fb0b0",
        shelf: "#dfe6d8",
        b1: "#3c9fa0",
        b2: "#ffd33a",
        b3: "#8579c4",
        floor: "#b5cfc2",
        check: "#2f7a78",
        shade: "#1f5a5f",
        s: "#d8554e",
        shi: "#f0806e",
        slo: "#a33a45",
        enamel: "#f4f0df",
        enamello: "#9fb6bd",
        chrome: "#7f95a8",
        dark: "#15294a",
        hair: "#3f2d3c",
      },
      wok: {
        tile: "#3b5f49",
        tilehi: "#7c9450",
        line: "#2f4f3e",
        sill: "#9fb0c0",
        sillo: "#6c8096",
        wok: "#33496e",
        woklo: "#1d2c4a",
        wokhi: "#5f7ba0",
        rim: "#a5b7c6",
        inner: "#22365a",
        flame: "#35a0da",
        core: "#d0f4fb",
        ring: "#121d36",
        m: "#b06a40",
        mhi: "#dd9a66",
        steel: "#d5e0e8",
        steello: "#8fa3b5",
        wood: "#b97646",
        steam: "#dfe6b0",
        pot: "#6f7f92",
        potlo: "#56667c",
        cu: "#5b9f5f",
        cuhi: "#a5c98c",
        flesh: "#e6efc0",
        seed: "#a9cc86",
        board: "#b0805a",
        boardhi: "#cfa175",
        boardlo: "#7d5745",
        leafhi: "#a3cf6e",
        leaf: "#5b9c3b",
        leaflo: "#39743c",
        hot: "#ea5a44",
      },
      grill: {
        wall: "#4a3a72",
        brick: "#3e2f64",
        smoke: "#745580",
        smoke2: "#9a7693",
        smoke3: "#c2a0aa",
        steel: "#7f96a5",
        steello: "#56707f",
        steelhi: "#b5c6ce",
        coal: "#241c38",
        glow: "#ff8a38",
        glow2: "#ffdc80",
        m: "#b5602d",
        mhi: "#e0954e",
        mlo: "#7b3a2c",
        burn: "#472031",
        stick: "#f5dba6",
        wire: "#463f5c",
      },
      pan: {
        table: "#4b2346",
        tablehi: "#67355c",
        shade: "#341632",
        rim: "#8ea3b6",
        rimlo: "#62788f",
        dome: "#b8c7d4",
        domehi: "#e6edf2",
        domelo: "#8095aa",
        slit: "#43576f",
        broth: "#f3dcae",
        clay: "#c8663a",
        claylo: "#8c4031",
        glow: "#ffdc80",
        plate: "#f4ead8",
        platelo: "#a48db4",
        pork: "#ec8c8a",
        porkhi: "#fbc6bd",
        cook: "#a35c36",
        cookhi: "#dba26c",
        g: "#7dac5c",
        ghi: "#b0d080",
        dip: "#d95a3c",
        pink: "#ec8ca2",
        pinkhi: "#fbb8c2",
        pinklo: "#b95f7c",
        rice: "#fff4dc",
        wood: "#e6bd84",
        stick2: "#58b0a6",
        tong: "#b3c2d0",
        tonglo: "#70869c",
      },
      gym: {
        wall: "#476784",
        wall2: "#587995",
        frame: "#5f7f9c",
        sky: "#f08a5c",
        skylo: "#ffc27e",
        tree: "#7a4a5c",
        floor: "#304d69",
        spill: "#8f6a68",
        shade: "#1d3550",
        y: "#ffd33a",
        yhi: "#ffe98a",
        ylo: "#c27a3c",
        n: "#14233f",
        nhi: "#5d82ad",
        rod: "#d5e0e8",
        rodlo: "#70869c",
        pad: "#3a8288",
        padlo: "#265c66",
        t: "#f4f0e6",
        tlo: "#a9b9cc",
        s: "#ee765b",
        padhi: "#58a5a5",
        rk: "#8fb2d4",
        rkhi: "#bcd6ea",
        hub: "#22385c",
        rodhi: "#f4f8fa",
      },
      ring: {
        wall: "#1f5580",
        light: "#3f7fa6",
        far: "#1a4770",
        mat: "#164a78",
        mathi: "#256397",
        rope: "#f4eede",
        ropelo: "#9fb6c6",
        rope2: "#c3cfd6",
        r: "#d94e3d",
        hi: "#ef7259",
        lo: "#ab3439",
        in: "#702236",
        lace: "#f3e6c4",
        tape: "#e3b792",
        tapein: "#c18d6d",
        s: "#ffd33a",
        shi: "#fff0a8",
        slo: "#c8823a",
        trim: "#fff3d6",
        trim2: "#7c69c4",
        lacelo: "#bda67b",
        cast: "#103b62",
      },
      massage: {
        wall: "#175a63",
        glow: "#3f8480",
        glow2: "#8fb88c",
        lamp: "#ffdf94",
        lamphi: "#fff6d4",
        cap: "#122c48",
        tray: "#a8663f",
        trayhi: "#c98a56",
        traylo: "#743f33",
        cloth: "#fbecce",
        clothlo: "#d6ba90",
        fold: "#b3946a",
        cord: "#cf7f48",
        cordlo: "#9a5434",
        towel: "#e6927a",
        towelhi: "#f9bda4",
        towello: "#b3644f",
        petal: "#fff8ea",
        heart: "#ffd33a",
        leaf: "#3a8a72",
        shade: "#5f332e",
        towel2: "#f0dcc0",
        towel2lo: "#b89a80",
      },
      ill: {
        cur: "#6a58a8",
        cur2: "#5a4996",
        sun: "#f0a070",
        sunhi: "#ffd49a",
        table: "#b27a58",
        tablelo: "#7d5047",
        bowl: "#ec8ca2",
        bowlhi: "#fbb8c2",
        bowllo: "#b95f7c",
        rice: "#fff4dc",
        ricelo: "#dcc49a",
        yolk: "#ffd33a",
        g: "#7dac5c",
        steel: "#d5e0e8",
        bl: "#4a3a86",
        blhi: "#6553a4",
        bllo: "#37296a",
        warm: "#8a5f8c",
        tube: "#fff8ea",
        tubelo: "#b8c0da",
        col: "#ee765b",
        ink: "#1c2f58",
        steam: "#b3a2d8",
        cap: "#3a9484",
        mark: "#8a8fbe",
      },
    },
  };

  // Grilled pork (mu ping): thin uneven slices that lie along the stick and overlap, 11 wide and 13 high from their upper left corner. Each: its edge, and its burnt corner.
  const SLICE = [
    [
      "q3-3 7-1 1.5 3 3 5 1.5 2.5-1.5 5 1 2.5-1 3.5-5 1.5-8-1.5l.5-3.5-1.5-4z",
      "m10 4q1.5 2.5-1.5 5l-.5-2.5z",
    ],
    [
      "q3-3 7-1.5 2 1 1.2 3.5l-.7 3q2.5 1.5 2 3.5-2 4.5-5 4.5-3.5 0-4-1l.5-3q-3.5-3-1-9z",
      "m9.5 8.5q-2 4.5-5 4.5l1.5-3.5z",
    ],
    [
      "q4-3 8 1 1 2-.5 4.5 2.5 1 2 3-1 3-3.5 3-3 3.5-5.5.5l-2-1.5 1.5-3q-3.5-2.5 0-7.5z",
      "m0 7.5q-2-1.5-1.6-4l2.6 1z",
    ],
  ];
  // xy: the slices of one stick, from the lowest to the top one, [x, y, which]. w: how thick the stick is.
  const pork = (k, w, xy) =>
    r6(k.stick, -w / 2, -20, w, 48) +
    xy
      .map(
        ([x, y, i]) =>
          p4(k.mlo, `M${n14(x + 1)} ${n14(y + 1)}${SLICE[i][0]}`) +
          p4(k.m, `M${x} ${y}${SLICE[i][0]}`) +
          p4(k.mhi, `M${x + 2} ${y + 1.5}l5-1.5-1 4.5-3.5 3z`),
      )
      .join("") +
    p4(
      k.burn,
      xy
        .slice(w < 2 ? 1 : 2)
        .map(([x, y, i]) => `M${x} ${y}${SLICE[i][1]}`)
        .join(""),
    );
  const TRIO = [
    [
      [-4, 3, 2],
      [-4.5, -6, 0],
      [-3.5, -16, 1],
    ],
    [
      [-4, 4, 1],
      [-3.5, -6.5, 2],
      [-4.5, -15.5, 0],
    ],
    [
      [-4.5, 3, 0],
      [-3, -7, 1],
      [-4, -16, 2],
    ],
  ];

  const big = {
    // half past three, and everybody is here because of the air-con
    "shopping-centre": (k) =>
      r6(k.wall, 0, 0, 72, 64) +
      p4(k.sky, "M0 0h40L20 15H0z") +
      p4(k.skylo, "M5 0h9L0 10V4zM22 0h10L14 15H3z") +
      p4(k.far, "M0 23h26v4H0zM52 30h20v3H52z") +
      p4(k.far2, "M0 27h26v3H0z") +
      r6(k.lit, 48, 47, 24, 17) +
      p4(k.glass, "M-2 39L74-3V30L-2 72z") +
      p4(k.dark, "M-2 36.500L74-5.500v5L-2 41.500z") +
      g4(
        "bag-3",
        l4(k.string, 1.3, "M61.500 13q0-5 3-5t3 5") +
          p4(k.c, "M59 12h11v13H59z") +
          r6(k.clo, 67, 12, 3, 13),
      ) +
      g4(
        "bag-2",
        l4(k.string, 1.5, "M15 31q0-7.500 5-7.500t5 7.500") +
          p4(k.b, "M10 30h20v21H10z") +
          p4(k.blo, "M25 30h5v21h-5z"),
      ) +
      g4(
        "bag-1",
        l4(k.string, 1.7, "M37.500 10q0-8.500 6-8.500t6 8.500") +
          p4(k.a, "M32.500 9h24v29h-24z") +
          p4(k.alo, "M50 9h6.500v29H50z") +
          p4(k.ahi, "M32.500 9H50v3.500H32.500z"),
      ) +
      p4(k.riser, "M-2 63H7V50H32V37H57V24H74V54L40 70H-2z") +
      l4(
        k.groove,
        1.3,
        "M11 53v11M16 53v11M21 53v11M26 53v11M36 40v13M41 40v13M46 40v13M51 40v13M61 27v13M66 27v13M71 27v9",
      ) +
      p4(k.step, "M7 50H32V53.500H7zM32 37H57V40.500H32zM57 24H74V27.500H57z") +
      p4(k.edge, "M28.500 50H32V53.500H28.500zM53.500 37H57V40.500H53.500z") +
      p4(k.base, "M4 68L72 32V43L30 65z") +
      p4(k.baselo, "M18 68L72 39v4L30 65z"),

    // eleven at night, and the only light in the street
    "convenience-store": (k) =>
      r6(k.sky, 0, 0, 72, 64) +
      p4(k.far, "M0 52V27h11v25z") +
      p4(k.lit, "M2 31h3v4H2zM2 40h3v4H2z") +
      l4(k.pole, 1.2, "M0 5q24 4 72-2M0 9q24 4 72-2") +
      r6(k.wall, 15, 9, 57, 42) +
      r6(k.sign, 15, 11, 57, 10) +
      r6(k.band2, 15, 13.5, 57, 5) +
      r6(k.in, 17, 23, 55, 28) +
      r6(k.cold, 59, 23, 13, 28) +
      g4(
        "sign",
        r6(k.pole, 7, 3, 2.4, 48) + r6(k.sign, 2, 12, 11, 11) + r6(k.band2, 2, 15, 11, 5),
      ) +
      p4(k.shelf, "M18 34h13v1.500H18zM18 42.500h13V44H18zM60 31h12v1.300H60zM60 40h12v1.300H60z") +
      p4(k.a, "M18.500 29.500q2.500-2 5 0l-.5 4.500h-4zM25 44h5v6h-5z") +
      p4(k.b, "M25 28h5v6h-5z") +
      p4(k.d, "M18.500 37q3-1.500 6 0l-.5 5.500h-5z") +
      p4(k.v, "M26 38h4v4.500h-4zM18.500 46h5v4h-5z") +
      [
        [61, 31, k.a],
        [65, 31, k.d],
        [69, 31, k.b],
        [61, 40, k.v],
        [65, 40, k.b],
        [69, 40, k.a],
        [61, 49.5, k.d],
        [65, 49.5, k.a],
        [69, 49.5, k.v],
      ]
        .map(([x, y, f]) => p4(f, `M${x} ${y}v-4l.8-1.300v-1.500h1.400v1.500l.8 1.300v4z`))
        .join("") +
      g4("door-left", p4(k.frame, "M32 23h11v28H32z") + r6(k.glass, 34, 25, 7, 24)) +
      g4("door-right", p4(k.frame, "M48 23h11v28H48z") + r6(k.glass, 50, 25, 7, 24)) +
      r6(k.walk, 0, 51, 72, 13) +
      p4(k.spill, "M17 51h55v13H8z") +
      r6(k.kerb, 0, 51, 17, 2) +
      g4(
        "cat",
        p4(k.catlo, "M34 60q9 3 23 0l2 1.500q-12 3-26 0z") +
          p4(k.cat, "M37 60q-3-7 5-8 9-1 13 3 3 5-1 5.500z") +
          p4(k.cat, "M32 51l1.500-4 2.500 2.300h2.500L41 47l1 4.500q.5 5-5 5t-5-5.500z") +
          p4(k.catlo, "M45 52l2 3.500 2-3.700zM50 52.500l1.500 3 2-2z") +
          l4(k.cat, 2.4, "M55 58q6 0 5 3-5 1-14 .5"),
      ),

    // half past twelve. He rang twice, and then he was gone
    parcel: (k) =>
      r6(k.sky, 0, 0, 72, 64) +
      p4(k.tree, "M0 50V12q7-8 15-1 8-9 18-2 9-8 18 1 10-7 21 1v39z") +
      p4(k.tree2, "M0 50V30q10-8 19 0 12-8 22 2 14-9 31-1v19z") +
      g4(
        "gate",
        p4(
          k.bar,
          "M3-1h4v50H3zM13-1h4v50h-4zM23-1h4v50h-4zM33-1h4v50h-4zM43-1h4v50h-4zM53-1h4v50h-4zM63-1h4v50h-4z",
        ) +
          p4(k.barlo, "M6-1h1v50H6zM16-1h1v50h-1zM66-1h1v50h-1z") +
          r6(k.bar, 0, 3, 72, 5) +
          r6(k.barhi, 0, 3, 72, 1.6),
      ) +
      r6(k.wall, 0, 52, 72, 12) +
      r6(k.wallhi, 0, 47, 72, 6) +
      r6(k.walllo, 0, 53, 72, 2) +
      p4(k.shade, "M12 52L50 53 68 47H74L63 53H13z") +
      g4(
        "box",
        p4(k.top, "M9 20L23 11H62L50 20z") +
          p4(k.box, "M9 20H50V52H11L9 50z") +
          p4(k.boxlo, "M50 20L62 11V42L50 52z") +
          p4(k.tape, "M22 20L35 11h8L31 20 29 52H21z") +
          p4(k.tape, "M9 24L50 32v8L9 32z") +
          p4(k.tapelo, "M50 32l12-4v7L50 40z") +
          p4(k.tape, "M9 44L50 20v8L16 52h-5L9 50z") +
          p4(
            k.tapelo,
            "M22 26.600l8 1.600-.5 5-6.500 3.800-1-.5zM22 38l7.300-4.200-.5 7.700L21.500 46z",
          ) +
          p4(k.t2, "M50 21l12-9v6l-12 9-13 3-1-6z") +
          p4(k.t2lo, "M50 21l12-9v6l-12 9z") +
          p4(k.label, "M32 37h15v11H32z") +
          p4(
            k.dark,
            "M34 39h1.500v5H34zM36.500 39h1v5h-1zM38.500 39h2v5h-2zM41.500 39h1v5h-1zM43.500 39H45v5h-1.500z",
          ) +
          r6(k.ink, 34, 45.3, 8, 1.3),
      ) +
      g4(
        "flowers",
        p4(k.tree2, "M48-1q4 6 9 3 2 9 9 6 1 6 7 6V-1z") +
          [
            [56, 1],
            [64, 5],
            [70, 12],
            [71, 1],
          ]
            .map(([x, y]) =>
              p4(k.fl, `M${x} ${y - 4.5}q4 1 3 4.500 3 2 1 5-3 1-4-1-3 3-5 0-1-3 2-4-1-4 3-4.500z`),
            )
            .join("") +
          dots4(k.flhi, 1.2, [
            [56, 1],
            [64, 5],
            [70, 12],
          ]),
      ),

    // half past ten, a little off the sides
    haircut: (k) =>
      r6(k.wall, 0, 0, 72, 64) +
      p4(k.light, "M18 0h30L24 48H-6z") +
      g4(
        "mirror",
        p4(k.frame, "M17 3h27q3 0 3 3v24H14V6q0-3 3-3z") +
          p4(k.glass, "M17 6h27v21H17z") +
          p4(k.glass2, "M33 6h11v11L30 27H20z"),
      ) +
      r6(k.shelf, 13, 30, 36, 3) +
      p4(k.b1, "M17 22h5v8h-5z") +
      p4(k.b2, "M24 25h4v5h-4z") +
      r6(k.floor, 0, 48, 72, 16) +
      checks(k.check, 36, 24, 15, [48, 51.5, 56.5, 64]) +
      g4(
        "pole",
        p4(k.dark, "M3 7h7v3H3zM3 30h7v3H3z") +
          r6(k.enamel, 4, 10, 5, 20) +
          p4(k.s, "M4 14l5-4v4l-5 4zM4 26l5-4v4l-5 4z") +
          p4(k.b1, "M4 20l5-4v3l-5 4z"),
      ) +
      e4(k.shade, 47, 60, 15, 3) +
      g4(
        "chair",
        e4(k.chrome, 44, 58, 12, 3.4) +
          e4(k.enamel, 44, 56.8, 10, 2.6) +
          p4(k.enamel, "M40 44h8l2 12H38z") +
          p4(k.enamello, "M45 44h3l2 12h-4z") +
          p4(k.chrome, "M30 42l4 1-9 12h-4zM12 53h14v3.500H12z") +
          p4(k.slo, "M28 41h29l-2 5H31q-3 0-3-3z") +
          p4(k.s, "M26 38q0-4 4-4h26l2 8H30q-4 0-4-4z") +
          p4(k.shi, "M26.200 37q.5-3 3.800-3h20v2.500H31q-3 0-4.800.5z") +
          p4(k.s, "M51 38L57 13q1-4 5-3l1 .3q4 1 3 5L60 42h-7q-2.500-1-2-4z") +
          p4(k.slo, "M60 42L66 15.300q.7-3-1-4.400 5 1 3.800 5.800L63 42z") +
          p4(k.shi, "M53 36l5.300-22q.5-2 2-2.300L55 36z") +
          p4(k.chrome, "M62 5h2l-.5 6h-2z") +
          p4(
            k.s,
            "M58 3.500q.5-3 3.500-2.500l4 1q2.500.7 2 3.200T64.500 7.500l-4-1q-3-.5-2.500-3z",
          ) +
          p4(k.enamel, "M34 29h4v8h-4z") +
          p4(k.dark, "M31 26h21q2 0 2 2t-2 2H31q-2 0-2-2t2-2z"),
      ) +
      l4(
        k.hair,
        1.2,
        "M11 60.500q3-2.500 6.500-1.500M13 62q2.500-1.500 5-1M23 62.500q3-1.700 5.500-.5M24 56.500q2.500-.7 4.500 1M33 62.500l5-1",
      ),

    // a quarter to seven, and the whole house knows what there is
    "cooked-home": (k) =>
      r6(k.tile, 0, 0, 72, 64) +
      p4(k.tilehi, "M22 0h46v23H13z") +
      l4(k.line, 1.2, "M0 10h72M0 23h72M0 36h72M2 10v13M70 10v13M60 23v13") +
      steam(k.steam, 14, 13, 14, 4, 4) +
      r6(k.sillo, 0, 51, 72, 13) +
      g4("flames", gas(k, [15, 24, 33, 42, 51, 60], 50, 15)) +
      r6(k.ring, 9, 49, 56, 2) +
      g4(
        "wok",
        l4(k.woklo, 2.6, "M8 19q-5-2-4 2t6 5M66 19q5-2 4 2t-6 5") +
          p4(k.wok, "M7 18H67q-5 26-30 26T7 18z") +
          p4(k.woklo, "M44 43q18-3 23-25-4 7-14 9-1 10-9 16z") +
          p4(k.wokhi, "M10 25q4 2 9 4 2 6 7 11-12-4-16-15z") +
          e4(k.rim, 37, 18, 30, 8.5) +
          e4(k.inner, 37, 19, 27, 6.5),
      ) +
      g4("turner", p4(k.wood, "M58-3l5 2-7 13-4-2z") + p4(k.steel, "M50 8l8 3-4 9H42z")) +
      g4(
        "food",
        p4(k.m, "M12 19q3-7 11-7 5-7 14-4 9-1 12 4 9 0 13 7-8 7-25 7T12 19z") +
          p4(k.mhi, "M25 20q1-4 5-4t3 4q-4 3-8 0zM44 21q0-4 4-4t4 4q-4 3-8 0z") +
          p4(k.hot, "M20 21l7 2v2l-7-2zM38 19l5-3 1 2-5 3zM41 12l6 2v2l-6-2zM53 19l5-2 1 2-5 2z") +
          basil(k, [
            [21, 16, -25],
            [31, 11, 15],
            [34, 22, -8],
            [47, 12, 28],
            [55, 16, -14],
          ]),
      ) +
      g4(
        "board",
        p4(k.boardlo, "M-2 58H53l4 8H-2z") +
          p4(k.boardhi, "M-2 52H49l4 9H-2z") +
          p4(k.cu, "M-2 50H13q4 0 4 5t-4 5H-2z") +
          e4(k.flesh, 14, 55, 3, 5) +
          [
            [22, 55],
            [29, 57],
            [37, 55],
          ]
            .map(
              ([x, y]) =>
                e4(k.cu, x, y + 1, 5, 3) + e4(k.flesh, x, y, 5, 3) + e4(k.seed, x, y, 2, 1),
            )
            .join(""),
      ),

    // a quarter to six. You smell it before you see it
    "street-food": (k) =>
      r6(k.wall, 0, 0, 72, 64) +
      p4(k.brick, "M0 1h11v5H0zM66 1h6v5h-6zM0 9h5v5H0zM59 9h13v5H59zM0 17h8v5H0z") +
      g4(
        "smoke",
        p4(k.smoke, "M10 28Q2 24 7 17 4 9 13 8 15 1 25-2H62Q68 5 60 10 62 17 54 19 55 27 46 28z") +
          p4(k.smoke2, "M17 28q-5-6 3-10-1-8 8-9 3-8 12-11h14q5 7-3 11 0 7-8 8 0 7-7 11z"),
      ) +
      r6(k.steello, 0, 22, 72, 6) +
      r6(k.coal, 0, 26, 72, 24) +
      p4(
        k.glow,
        "M2 31l6-2 5 3-3 5H4zM20 29l7 1 2 5-7 2zM37 31l5-3 6 3-2 5h-7zM55 29l7 1 1 5-7 2zM10 41l7-2 3 5-6 3zM28 40l6-1 3 5-7 2zM46 41l6-2 4 5-7 3z",
      ) +
      l4(k.wire, 1.2, "M0 29h72M0 46h72") +
      r6(k.steel, 0, 50, 72, 14) +
      r6(k.steelhi, 0, 48.5, 72, 3) +
      dots4(k.coal, 2.2, [
        [9, 59],
        [27, 59],
        [45, 59],
        [63, 59],
      ]) +
      [
        [9, 33, 0],
        [26, 32, 1],
        [43, 33, 2],
        [60, 32, 0],
      ]
        .map(([x, y, i]) =>
          g4("skewer", pork(k, 1.8, TRIO[i]), `translate(${x} ${y}) rotate(12) scale(.92 1)`),
        )
        .join(""),

    // half past eight. Who put this on? Nobody knows
    "dinner-friends": (k) =>
      r6(k.table, 0, 0, 72, 64) +
      e4(k.tablehi, 30, 26, 42, 27) +
      e4(k.shade, 41, 47, 25, 15) +
      e4(k.platelo, 9, 11, 15, 10) +
      e4(k.plate, 9, 9.5, 15, 10) +
      slice(k.pork, k.porkhi, 5, 5, -20) +
      slice(k.pork, k.porkhi, 9, 12, -12) +
      e4(k.platelo, 65, 9, 13, 8.5) +
      e4(k.plate, 65, 7.5, 13, 8.5) +
      p4(k.g, "M55 7q3-7 9-4 7-3 9 4-2 5-9 4.500-8 .5-9-4.500z") +
      p4(k.pinklo, "M-3 53h23q-1 12-11 12T-3 53z") +
      e4(k.pinkhi, 8.5, 53, 11.5, 6) +
      e4(k.rice, 8.5, 53.5, 9, 4.3) +
      e4(k.platelo, 64, 57.5, 9, 6) +
      e4(k.plate, 64, 56, 9, 6) +
      e4(k.dip, 64, 56, 6.3, 3.9) +
      g4(
        "pan",
        e4(k.claylo, 36, 43, 22, 16) +
          e4(k.clay, 36, 40.5, 22, 16) +
          p4(k.glow, "M23 51l6 2.500v3l-6-3zM33 54.300h6v3h-6zM49 51l-6 2.500v3l6-3z") +
          e4(k.rimlo, 36, 35, 26, 16.5) +
          e4(k.rim, 36, 33, 26, 16.5) +
          e4(k.broth, 36, 33, 23, 14) +
          p4(k.g, "M15 33q2-6 7-5l-1 6q-3 3-6-1zM40 43.500q5-5 9-2-3 5-9 2z") +
          p4(k.dome, "M20 32Q22 15 36 15T52 32Q49 41 36 41T20 32z") +
          p4(k.domelo, "M43 16.300Q51 20 52 32 49 41 36 41 49 36 43 16.300z") +
          p4(k.domehi, "M22.500 31Q23.500 19 33 17 28 22 27 31 25 34 22.500 31z") +
          l4(k.slit, 1.8, "M29.500 34l-1 4M36 35v4M42.500 34l1 4") +
          slice(k.cook, k.cookhi, 30, 28.5, -14),
      ) +
      g4(
        "chopsticks-1",
        slice(k.cook, k.cookhi, 44.5, 24, 18) +
          l4(k.wood, 2.3, "M75 15.500L46 21.500M75 24L46.500 26"),
      ) +
      g4("chopsticks-2", l4(k.stick2, 2.3, "M-3 61L22 36M5 66L24.500 38")) +
      g4(
        "tongs",
        slice(k.pork, k.porkhi, 30, 17.5, -24) +
          l4(k.tonglo, 2.6, "M15-3L30.500 17") +
          l4(k.tong, 2.6, "M7-3L26 19"),
      ),

    // half past six. Nobody else is that mad
    gym: (k) =>
      r6(k.wall, 0, 0, 72, 64) +
      r6(k.wall2, 0, 0, 72, 10) +
      r6(k.frame, 32, -2, 36, 34) +
      r6(k.sky, 35, -2, 30, 31) +
      r6(k.skylo, 35, 15, 30, 14) +
      p4(k.tree, "M35 29v-4q4-5 9-1 5-5 11 0 5-4 10 0v5z") +
      r6(k.frame, 49, -2, 3, 32) +
      r6(k.floor, 0, 46, 72, 18) +
      p4(k.spill, "M34 46h32l8 18H26z") +
      e4(k.shade, 21, 57, 18, 3) +
      g4(
        "bench",
        p4(k.n, "M61 54h3.5v8H61zM49 50h3v8h-3z") +
          p4(k.padlo, "M45 46v3.5L57 59h15v-4z") +
          p4(k.pad, "M45 46h13l14 9.5H57z") +
          p4(k.padhi, "M45 46h4l12 9.5h-4z"),
      ) +
      g4(
        "rack",
        p4(k.rk, "M55 10h4v42h-4zM38 8h5v52h-5zM34 58h15v4H34z") +
          p4(k.rkhi, "M38 8h2v50h-2zM55 10h1.5v42H55z"),
      ) +
      g4(
        "bar",
        plate(k, 67, 24.5, 5, 12, 3) +
          r6(k.rod, 24, 23, 42, 3.5) +
          r6(k.rodlo, 24, 25, 42, 1.5) +
          p4(k.hub, "M37 25.5h7v4h-7zM54 25.5h6v3.5h-6z") +
          plate(k, 17, 25, 14.5, 22, 4.5),
      ) +
      g4(
        "towel",
        p4(k.t, "M44.5 23q0-1.5 1.5-1.5h6q1.5 0 1.5 1.5v17h-9z") +
          r6(k.tlo, 51, 23, 2.5, 17) +
          r6(k.s, 44.5, 34, 9, 3),
      ),

    // half past four, and the next round begins
    "muay-thai": (k) =>
      r6(k.wall, 0, 0, 72, 64) +
      p4(k.light, "M14 0h30L22 50H-8z") +
      r6(k.far, 0, 42, 72, 10) +
      r6(k.mat, 0, 47, 72, 17) +
      r6(k.rope2, 0, 27, 72, 3.5) +
      r6(k.rope, 0, 6, 72, 5) +
      r6(k.ropelo, 0, 9.7, 72, 1.5) +
      g4(
        "shorts",
        p4(
          k.s,
          "M41 14H67Q69 27 73 39 69.5 42 69 48L57 49.5 54.5 36 52 49.5 39 48Q38.5 42 35 39 39 27 41 14z",
        ) +
          p4(k.shi, "M46 15q-3 14-3.5 31l4 .7Q47 28 50 15zM59 15q4 16 4 32l3-.4Q65 29 62 15z") +
          p4(
            k.slo,
            "M53 15l1.5 21 1.5-21zM57 49.5L54.5 36l-.5 2.5zM41.5 15l-3 15 5-15zM67 15l2.5 13-5-13z",
          ) +
          l4(k.trim, 2.2, "M35 38.5Q38.5 42 39.2 47.5L52 49M73 38.5Q69.5 42 68.8 47.5L57 49") +
          p4(k.trim2, "M40 3.5H68V15H40z") +
          r6(k.trim, 40, 8, 28, 2.4),
        "translate(9 0) scale(.86)",
      ) +
      e4(k.cast, 38, 58, 32, 4) +
      g4(
        "gloves",
        glove(k, 0, 1, "translate(35 54) rotate(85) scale(.58)") +
          glove(k, 0, 0, "translate(18.5 58.5) rotate(-2) scale(.7)"),
      ),

    // seven. The lady asks: soft or strong?
    massage: (k) =>
      r6(k.wall, 0, 0, 72, 64) +
      p4(k.glow, "M50 8h12l20 56H24z") +
      p4(k.glow2, "M52 8h8l12 56H37z") +
      g4(
        "lamp",
        r6(k.cap, 55.3, -1, 1.4, 4) +
          p4(k.lamp, "M48 3h16l3 9H45z") +
          p4(k.lamphi, "M51 3h5l-1 9h-6z") +
          p4(k.cap, "M48 2h16v1.800H48z"),
      ) +
      g4(
        "towels",
        p4(k.towel, "M7 33h26v17H7z") +
          p4(k.towello, "M7 45h26v5H7z") +
          c7(k.towelhi, 7, 41.5, 8.5) +
          l4(k.towello, 1.5, "M7 37a4.500 4.500 0 1 1-4.500 4.500M7 39.700a2 2 0 1 1-1.500 2") +
          p4(k.towel2, "M10 18h22v15H10z") +
          p4(k.towel2lo, "M10 29h22v4H10z") +
          c7(k.lamphi, 10, 25.5, 7.5) +
          l4(k.towel2lo, 1.5, "M10 21.500a4 4 0 1 1-4 4"),
      ) +
      p4(k.trayhi, "M0 50h72v5H0z") +
      p4(k.tray, "M0 55h72v6H0z") +
      r6(k.traylo, 0, 61, 72, 3) +
      p4(k.shade, "M10 52.500q20-3.500 52 0-26 4-52 0z") +
      g4("compress-2", compress(k), "translate(62 42) rotate(62) scale(-.58 .58)") +
      g4("compress", compress(k), "translate(39 24) scale(-.94 .94)") +
      g4(
        "blossom",
        p4(
          k.petal,
          "M14 55q-7-1-7-6 5-2 7 4 0-7 5-7 4 4-1 8 6-3 8 1 0 4-8 3 4 3 1 6-5 1-4.500-6-4 5-7.500 4-1-5 7-6z",
        ) + c7(k.heart, 15.5, 54.5, 2),
      ),

    // half past two in bed. Somebody brought this
    "ill-home": (k) =>
      r6(k.cur, 0, 0, 72, 64) +
      p4(k.sun, "M8 0h20l3 40H2z") +
      p4(k.sunhi, "M14 0h7l2 40H11z") +
      p4(k.cur2, "M0 0h4l-3 40h-1zM34 0h5l2 40h-6zM47 0h5l2 40h-5zM60 0h5l3 40h-6z") +
      r6(k.tablelo, 32, 35, 40, 12) +
      r6(k.table, 30, 32, 42, 4) +
      steam(k.steam, 46, 16, 16, 4, 4) +
      steam(k.steam, 58, 15, 14, 4, 3) +
      g4(
        "bowl",
        p4(k.bowllo, "M46 31h12v2H46z") +
          p4(k.bowl, "M36.5 18h31q-1 14-11 14h-9q-10 0-11-14z") +
          p4(k.bowllo, "M59 20h8q-2 12-11 12h-4q7-3 7-12z") +
          e4(k.bowlhi, 52, 18, 15.5, 4.6) +
          e4(k.rice, 52, 18.3, 12.8, 3.2) +
          e4(k.yolk, 48, 17.8, 3.8, 1.7) +
          p4(k.g, "M54 17l3-.5.5 1.5-3 .5zM56 19.5l3-.5.5 1.5-3 .5z") +
          p4(k.steel, "M60 18l7-10 2.3 1.5-6 9z"),
      ) +
      g4(
        "blanket",
        p4(k.bl, "M-2 37Q14 31 32 37 52 43 74 38V66H-2z") +
          p4(k.warm, "M3 35.3Q14 33 27 35.5L36 66H8z") +
          l4(
            k.blhi,
            1.8,
            "M-2 52Q16 45 36 51 54 56 74 51M48 41L45 66M63 40L62 66M30 36.5L33 66M12 34.5L9 66",
          ) +
          p4(k.bllo, "M-2 37Q14 31 32 37 52 43 74 38v2Q52 45 32 39 14 33-2 39z"),
      ) +
      g4(
        "thermometer",
        p4(k.bllo, "M-22 1H31a5.5 5.5 0 0 1 0 11H-18a8 8 0 1 1-4-11z") +
          p4(k.tube, "M-19.5-5.5H30a5.5 5.5 0 0 1 0 11H-19.5a8 8 0 1 1 0-11z") +
          p4(k.tubelo, "M-19 2.2H35q-1.5 3.3-5 3.3H-19.5q-2.5 2.5-6 2.5-4-.5-6-3.5 7 3 12.5-2.3z") +
          c7(k.col, -25, 0, 4.8) +
          r6(k.col, -25, -1.8, 52, 3.8) +
          p4(k.mark, "M-5-5.5h1.8v2.7H-5zM6-5.5h1.8v2.7H6zM17-5.5h1.8v2.7H17z"),
        "translate(36 50) rotate(-13)",
      ),
  };
  // The neighbour's glove, as on the sill of his window: it stands on its cuff, which is at 0 0, its thumb on the left. 57 high.
  // small: a cream cuff instead of the laces. lies: it is turned by a quarter, so one looks into it, and the plaster is on the other one.
  function glove(k, small2, lies, t) {
    return (
      `<g transform="${t}">` +
      p4(k.r, "M-5-7Q-9-13-10-23-11-32-15-39-18-49-11-54-4-58 7-55 17-52 16-37 15-24 8-12L5-7z") +
      p4(k.lo, "M5-8Q15-24 16-37 17-52 7-55 12-47 11-37 10-24 2-8z") +
      p4(k.hi, "M-14-44Q-13-54 3-54-7-52-14-44z") +
      p4(k.in, "M-4-14Q1-19-2-27-6-36-16-40L-15-35Q-6-30-4-23z") +
      p4(k.r, "M-5-11Q-14-12-20-20-25-29-22-36-18-40-13-36-6-30-3-20-2-14-5-11z") +
      p4(k.lo, "M-5-11Q-14-12-20-20-23-26-23-31-17-20-4-16z") +
      (small2
        ? p4(k.lace, "M-12 0L-9-14H9L12 0Q0 2-12 0z") + p4(k.lacelo, "M12 0L9-14H4L5 1q4 0 7-1z")
        : p4(k.r, "M-12 0L-9-13H9L12 0z") +
          p4(k.lo, "M12 0L9-13Q8-5 4 0z") +
          p4(k.lace, "M-12-3Q0-1 12-3V1Q0 3-12 1z") +
          l4(k.lace, 2, "M-9-4l7-4-7-4M-2-4l-7-4 7-4")) +
      (lies
        ? e4(k.lace, 0, 0, 12, 4) + e4(k.in, 0, 0, 10, 3)
        : `<g transform="translate(4-40) rotate(-18)"><rect fill="${k.tape}" x="-8" y="-3" width="16" height="6" rx="3"/>${r6(k.tapein, -3, -3, 6, 6)}</g>`) +
      "</g>"
    );
  }

  const small = {
    "shopping-centre": (k) =>
      r6(k.wall, 0, 0, 44, 40) +
      p4(k.sky, "M0 0h22L10 9H0z") +
      p4(k.far2, "M0 14h14v3H0z") +
      r6(k.lit, 32, 30, 12, 10) +
      p4(k.glass, "M-1 23L45-2V20L-1 45z") +
      p4(k.dark, "M-1 21.500L45-3.500v3.200L-1 24.700z") +
      g4(
        "bag-3",
        p4(k.c, "M36.500 8H43v8h-6.500z") + l4(k.string, 1.2, "M38 8q0-2.500 1.800-2.500T41.500 8"),
      ) +
      g4(
        "bag-2",
        l4(k.string, 1.4, "M6.500 19.500q0-5 3.300-5t3.200 5") +
          r6(k.b, 3, 18.5, 13.5, 13.5) +
          r6(k.blo, 13, 18.5, 3.5, 13.5),
      ) +
      g4(
        "bag-1",
        l4(k.string, 1.5, "M22.500 6.500q0-5.500 4.300-5.500t4.200 5.500") +
          r6(k.a, 18.7, 5.5, 16.3, 18.5) +
          r6(k.alo, 31, 5.5, 4, 18.5),
      ) +
      p4(k.riser, "M-1 40H2V31.500H18.500V23.500H35.500V15.500H45V32L30 44H-1z") +
      l4(k.groove, 1.3, "M6 34v6M10 34v6M14 34v5M22.500 26v6M26.500 26v5M30.500 26v4M39.500 18v6") +
      p4(k.step, "M2 31.500H18.500V34H2zM18.500 23.500h17V26h-17zM35.500 15.500H45V18h-9.500z") +
      p4(k.edge, "M15.800 31.500h2.700V34h-2.700zM32.800 23.500h2.700V26h-2.700z") +
      p4(k.base, "M4 42L44 21v7.500L20 41z"),

    "convenience-store": (k) =>
      r6(k.sky, 0, 0, 44, 40) +
      r6(k.far, 0, 19, 7, 13) +
      l4(k.pole, 1.2, "M0 3q14 2 44-1") +
      r6(k.sign, 10, 6, 34, 7) +
      r6(k.band2, 10, 7.8, 34, 3.4) +
      r6(k.in, 10, 13, 34, 19) +
      r6(k.cold, 36.5, 13, 8, 19) +
      g4(
        "sign",
        r6(k.pole, 4, 4, 1.8, 28) + r6(k.sign, 1.5, 8, 7, 7) + r6(k.band2, 1.5, 9.8, 7, 3.4),
      ) +
      p4(k.a, "M11 17q3-2 6 0l-.5 4.500h-5z") +
      p4(k.b, "M11 25.500h6V31h-6z") +
      p4(k.shelf, "M10 21h8v1.500h-8zM10 30.500h8V32h-8z") +
      [
        [38, 21, k.a],
        [41, 21, k.d],
        [38, 30, k.b],
        [41, 30, k.a],
      ]
        .map(([x, y, f]) => p4(f, `M${x} ${y}v-3l.5-1.200v-1.500h1.400v1.500l.5 1.200v3z`))
        .join("") +
      p4(k.frame, "M18.500 13h7.500v19h-7.500zM29 13h7.500v19H29z") +
      p4(k.glass, "M20 14.500h4.500v16H20zM30.500 14.500H35v16h-4.500z") +
      r6(k.walk, 0, 32, 44, 8) +
      p4(k.spill, "M10 32h34v8H4z") +
      g4(
        "cat",
        p4(k.cat, "M21 36.800q-1-5 5-5.500 6 0 7.500 3 1 2.500-1 2.500z") +
          p4(
            k.cat,
            "M18 31.300l1-3 1.700 1.600h1.600L24 28.300l.8 3q.2 3.500-3.300 3.500T18 31.300z",
          ) +
          l4(k.cat, 1.8, "M32 35.800q4 0 3.500 1.700-4 .6-9 .3") +
          p4(k.catlo, "M27 31.300l1.300 2.500 1.500-2.300z"),
      ),

    parcel: (k) =>
      r6(k.tree, 0, 0, 44, 40) +
      p4(k.sky, "M0 0h44v5q-5-3-10 1-6-4-12 0-6-4-12 0-5-3-10 0z") +
      g4(
        "gate",
        p4(
          k.bar,
          "M1-1h3v32H1zM8-1h3v32H8zM15-1h3v32h-3zM22-1h3v32h-3zM29-1h3v32h-3zM36-1h3v32h-3z",
        ) +
          r6(k.bar, 0, 1.5, 44, 3.5) +
          r6(k.barhi, 0, 1.5, 44, 1.2),
      ) +
      r6(k.wall, 0, 32, 44, 8) +
      r6(k.wallhi, 0, 29, 44, 4) +
      p4(k.shade, "M8 32.500h23l10-4h3l-6 4.500z") +
      g4(
        "box",
        p4(k.top, "M5 12.500L13 7H39L31 12.500z") +
          r6(k.box, 5, 12.5, 26, 19.5) +
          p4(k.boxlo, "M31 12.500L39 7V26.500L31 32z") +
          p4(k.tape, "M12.500 12.500L20.500 7h5L18 12.500 17 32H12z") +
          p4(k.tape, "M5 15.500L31 20v5L5 20.500z") +
          p4(k.tapelo, "M31 20l8-3v4.500L31 25z") +
          p4(k.tapelo, "M12.400 16.800l5.400.9-.2 5-5.400-1z") +
          r6(k.label, 19, 22, 10.5, 8) +
          p4(
            k.dark,
            "M20.500 23.500h1.400v5h-1.400zM23 23.500h2.200v5H23zM26.400 23.500h1.400v5h-1.400z",
          ),
      ) +
      [
        [35.5, 0.5],
        [41, 4],
      ]
        .map(([x, y]) =>
          p4(
            k.fl,
            `M${x} ${y - 3}q3 .700 2 3 2 1.500.700 3.500-2 .700-2.700-.700-2 2-3.500 0-.7-2 1.400-2.700-.700-2.700 2.100-3.100z`,
          ),
        )
        .join(""),

    haircut: (k) =>
      r6(k.wall, 0, 0, 44, 40) +
      p4(k.light, "M12 0h17L14 30H-3z") +
      g4(
        "mirror",
        p4(k.frame, "M11 2h15q2 0 2 2v15H9V4q0-2 2-2z") +
          r6(k.glass, 11, 4, 15, 12) +
          p4(k.glass2, "M20 4h6v6l-9 6h-5z"),
      ) +
      r6(k.shelf, 8, 18, 22, 2) +
      r6(k.floor, 0, 30, 44, 10) +
      checks(k.check, 22, 16, 11, [30, 34, 40]) +
      g4(
        "pole",
        r6(k.enamel, 2.5, 7, 4, 14) +
          p4(k.s, "M2.500 10.500l4-3.500v3.500l-4 3.500zM2.500 18l4-3.500V18l-4 3.500z") +
          p4(k.dark, "M2 5h5v2.300H2zM2 20h5v2.300H2z"),
      ) +
      g4(
        "chair",
        e4(k.chrome, 26, 36.5, 8, 2.3) +
          p4(k.enamel, "M23.500 27h5l1.500 9h-8z") +
          p4(k.chrome, "M17 26l3 .6-5 7.400h-3zM8 33h8v2.500H8z") +
          p4(k.slo, "M16.500 25H34l-1 3.500H18z") +
          p4(k.s, "M15 23.500q0-2.500 2.500-2.500H33l1.500 5H17.500Q15 26 15 23.500z") +
          p4(k.s, "M30 24L34 8.500q.6-2.500 3-2 3 .5 2.300 3.500L35.500 26H32q-2.500 0-2-2z") +
          p4(k.slo, "M35.500 26L39.300 10q.4-1.800-.5-2.700 2.700.9 2 3.700L37.500 26z") +
          p4(
            k.s,
            "M34.500 2.500q.4-2 2.500-1.600l2 .5q1.800.5 1.400 2.200T38.300 5l-2-.5q-2-.4-1.800-2z",
          ) +
          r6(k.enamel, 20, 18, 2.6, 4) +
          r6(k.dark, 17.5, 16, 14, 2.6),
      ),

    "cooked-home": (k) =>
      r6(k.tile, 0, 0, 44, 40) +
      p4(k.tilehi, "M13 0h28v16H7z") +
      l4(k.line, 1.2, "M0 7h44M0 16h44M0 25h44M3 7v9M41 7v9M37 16v9") +
      steam(k.steam, 9, 8.5, 9, 3, 3) +
      r6(k.sillo, 0, 31, 44, 9) +
      g4("flames", gas(k, [10, 18, 26, 34], 31.5, 11)) +
      r6(k.ring, 5, 30.5, 34, 1.8) +
      g4(
        "wok",
        l4(k.woklo, 2, "M4.5 12.5q-3.5-1.5-3.3 1t4 3M39.5 12.5q3.5-1.5 3.3 1t-4 3") +
          p4(k.wok, "M4 11.5H40q-3 16-18 16T4 11.5z") +
          p4(k.woklo, "M26.5 27q11-2 13.5-15.5-2.5 4.5-8.5 5.7-.5 6.3-5 9.8z") +
          p4(k.wokhi, "M6.5 16.5q2.2 1.5 5 2.3 1.3 4 4.5 6.5-7-2.2-9.5-8.8z") +
          e4(k.rim, 22, 11.5, 18, 5.4) +
          e4(k.inner, 22, 12, 16.3, 4.1),
      ) +
      g4(
        "turner",
        p4(k.wood, "M36-2l3.5 1.3-4.5 9-2.8-1z") + p4(k.steel, "M30 5.5l5.5 2.2L32.5 13H24z"),
      ) +
      g4(
        "food",
        p4(k.m, "M7.5 12q2-4.5 7-4.5 3-4.5 8.5-2.5 5.5-1 7.5 2.5 5 0 6.5 4.5-5 4-15 4T7.5 12z") +
          p4(k.hot, "M12 13l4.5 1v2L12 15zM25.5 12l4 1v2l-4-1zM23.5 7l4 1v2l-4-1z") +
          basil(
            k,
            [
              [13, 10, -22],
              [20, 7, 12],
              [21, 13, -8],
              [31.5, 10, 20],
            ],
            0.72,
          ),
      ) +
      g4(
        "board",
        r6(k.boardlo, -1, 35, 36, 6) +
          p4(k.boardhi, "M-1 32H32l3.5 7H-1z") +
          p4(k.cu, "M-1 31.5H8q3 0 3 3t-3 3H-1z") +
          e4(k.flesh, 9, 34.5, 2.2, 3) +
          [
            [14.5, 34.5],
            [20, 36.5],
            [26, 34.8],
          ]
            .map(([x, y]) => e4(k.cu, x, y + 0.6, 3, 1.9) + e4(k.flesh, x, y, 3, 1.8))
            .join(""),
      ),

    "street-food": (k) =>
      r6(k.wall, 0, 0, 44, 40) +
      p4(k.brick, "M-1 1H7v4h-8zM39 1h6v4h-6zM35 8h10v4H35z") +
      g4(
        "smoke",
        p4(k.smoke, "M6 17Q1 14 5 10 3 5 9 4 11-1 17-2H37Q41 3 36 6 37 11 32 12 32 16 28 17z") +
          p4(k.smoke2, "M12 17q-4-4 2-6-1-5 5-6 2-5 8-7h7q3 5-2 7 0 5-5 6 0 4-4 6z"),
      ) +
      r6(k.steello, 0, 14, 44, 4) +
      r6(k.coal, 0, 17, 44, 15) +
      p4(
        k.glow,
        "M0 20l4-1 2 4-4 2zM13 19l5 1 1 4-5 1zM28 20l4-1 2 4-5 1zM8 27l5-1 1 4H9zM23 27l4-1 2 4h-5zM38 26l5 1v4h-4z",
      ) +
      r6(k.steel, 0, 32, 44, 8) +
      r6(k.steelhi, 0, 31, 44, 2) +
      [
        [7.5, 20.5, 0],
        [21.5, 20, 1],
        [35.5, 20.5, 2],
      ]
        .map(([x, y, i]) =>
          g4("skewer", pork(k, 2.4, TRIO[i]), `translate(${x} ${y}) rotate(12) scale(.72)`),
        )
        .join(""),

    "dinner-friends": (k) =>
      r6(k.table, 0, 0, 44, 40) +
      e4(k.shade, 25, 29, 16, 9) +
      e4(k.plate, 4, 5, 9.5, 6.5) +
      slice(k.pork, k.porkhi, 5, 5.5, -15) +
      e4(k.plate, 41, 4, 8.5, 6) +
      p4(k.g, "M34.500 4.500q2-5 6-3l4-1v8h-5q-4 0-5-4z") +
      p4(k.pinklo, "M-2 33h14q-.500 8-7 8T-2 33z") +
      e4(k.pinkhi, 5, 33, 7, 4) +
      e4(k.rice, 5, 33.3, 5.2, 2.7) +
      e4(k.plate, 39, 34.5, 6, 4.3) +
      e4(k.dip, 39, 34.5, 4, 2.6) +
      g4(
        "pan",
        e4(k.clay, 22, 25.5, 13.5, 10.5) +
          p4(
            k.glow,
            "M14.500 32l4 1.700v2l-4-2zM20.200 34h3.600v2h-3.600zM29.500 32l-4 1.700v2l4-2z",
          ) +
          e4(k.rimlo, 22, 21.5, 16, 10.5) +
          e4(k.rim, 22, 20.2, 16, 10.5) +
          e4(k.broth, 22, 20.2, 13.7, 8.6) +
          p4(k.g, "M9 20.500q1-4 4.500-3.500l-.5 4q-2.500 2-4-.5z") +
          p4(k.dome, "M12.500 19.500Q13.500 9 22 9T31.500 19.500Q30 25 22 25T12.500 19.500z") +
          p4(k.domelo, "M26.500 9.900Q31 12.500 31.500 19.500 30 25 22 25 30 22 26.500 9.900z") +
          l4(k.slit, 1.4, "M18.700 20.800l-.6 2.400M22.300 21.300v2.500M26 20.800l.6 2.400"),
      ) +
      slice(k.cook, k.cookhi, 20.5, 15.5, -12, " scale(.85)") +
      g4("chopsticks-1", l4(k.wood, 1.9, "M46 10L25 13.200M46 16L25.500 16.500")) +
      g4("chopsticks-2", l4(k.stick2, 1.9, "M-2 38.500L14 21M3 42L16 23")),

    gym: (k) =>
      r6(k.wall, 0, 0, 44, 40) +
      r6(k.wall2, 0, 0, 44, 6) +
      r6(k.frame, 20, -1, 22, 21) +
      r6(k.sky, 22, -1, 18, 19) +
      r6(k.skylo, 22, 10, 18, 8) +
      r6(k.floor, 0, 28, 44, 12) +
      p4(k.spill, "M22 28h18l6 12H18z") +
      g4(
        "rack",
        p4(k.rk, "M35 6h2.5v26H35zM23.5 5h3.5v32h-3.5zM20 35.5h11V38H20z") +
          r6(k.rkhi, 23.5, 5, 1.4, 30.5),
      ) +
      g4(
        "bar",
        plate(k, 41, 15.5, 3.5, 8.5, 2) +
          r6(k.rod, 14, 14.3, 27, 3) +
          r6(k.rodlo, 14, 16.1, 27, 1.2) +
          plate(k, 10.5, 15.8, 9.5, 14.5, 3),
      ) +
      g4(
        "towel",
        p4(k.t, "M28 14.5q0-1.2 1.2-1.2h4q1.2 0 1.2 1.2V26H28z") + r6(k.s, 28, 21.5, 6.4, 2.4),
      ),

    "muay-thai": (k) =>
      r6(k.wall, 0, 0, 44, 40) +
      p4(k.light, "M8 0h18L13 31H-5z") +
      r6(k.mat, 0, 29, 44, 11) +
      r6(k.rope2, 0, 17, 44, 2.4) +
      r6(k.rope, 0, 3.5, 44, 3.4) +
      r6(k.ropelo, 0, 5.8, 44, 1.2) +
      g4(
        "shorts",
        p4(
          k.s,
          "M25.5 9H41.5Q42.5 17 45 24 42.7 26 42.5 30L35.2 31 33.5 22.5 32 31 24.5 30Q24.2 26 22 24 24.5 17 25.5 9z",
        ) +
          p4(k.shi, "M28.5 9q-1.7 9-1.7 20l2.7.4Q29.7 18 31.5 9z") +
          p4(k.slo, "M32.7 9l.8 13.5 1-13.5z") +
          l4(
            k.trim,
            1.7,
            "M22 23.5Q24.3 26 24.7 29.5L32 30.5M45 23.5Q42.7 26 42.3 29.5L35.3 30.5",
          ) +
          r6(k.trim2, 25, 1.8, 17, 7.7) +
          r6(k.trim, 25, 4.8, 17, 1.6),
        "translate(4.5 0) scale(.88)",
      ) +
      e4(k.cast, 23, 36, 19, 2.8) +
      g4(
        "gloves",
        glove(k, 1, 1, "translate(21 33) rotate(85) scale(.38)") +
          glove(k, 1, 0, "translate(11 36) rotate(-3) scale(.44)"),
      ),

    massage: (k) =>
      r6(k.wall, 0, 0, 44, 40) +
      p4(k.glow, "M30 4h8l14 36H14z") +
      p4(k.glow2, "M32 4h5l8 36H23z") +
      g4("lamp", p4(k.lamp, "M29 1h11l2 6H27z") + r6(k.cap, 29, 0, 11, 1.3)) +
      g4(
        "towels",
        r6(k.towel, 4, 20.5, 15, 10.5) +
          c7(k.towelhi, 4, 25.8, 5.2) +
          l4(k.towello, 1.3, "M4 23a2.800 2.800 0 1 1-2.800 2.800") +
          r6(k.towel2, 6, 11, 13, 9.5) +
          c7(k.lamphi, 6, 15.8, 4.7) +
          l4(k.towel2lo, 1.3, "M6 13.300a2.500 2.500 0 1 1-2.500 2.500"),
      ) +
      r6(k.trayhi, 0, 31, 44, 4) +
      r6(k.tray, 0, 34, 44, 6) +
      p4(k.shade, "M12 33q12-2.500 30 0-14 2.500-30 0z") +
      g4("compress-2", compress(k), "translate(38.500 25.500) rotate(62) scale(-.38 .38)") +
      g4("compress", compress(k), "translate(24 15) scale(-.6 .6)") +
      g4(
        "blossom",
        p4(
          k.petal,
          "M9 34.500q-5-.5-4.500-4 3.500-1 5 2.500 0-5 3.500-4.800 2.500 2.800-.7 5.600 4-2 5.500.7 0 3-5.500 2 2.500 2.500.5 4-3.500.5-3-4z",
        ) + c7(k.heart, 10.2, 34, 1.5),
      ),

    "ill-home": (k) =>
      r6(k.cur, 0, 0, 44, 40) +
      p4(k.sun, "M4 0h13l2 24H1z") +
      p4(k.cur2, "M21 0h4l1 24h-4zM31 0h4l1 24h-4z") +
      r6(k.tablelo, 19, 21, 25, 8) +
      r6(k.table, 18, 19, 26, 3) +
      steam(k.steam, 29, 8.5, 8, 2.5, 2.5) +
      steam(k.steam, 36, 8, 7, 2.5, 2) +
      g4(
        "bowl",
        p4(k.bowl, "M21.5 10H41.5q-.5 9.5-7 9.5h-6q-6.5 0-7-9.5z") +
          p4(k.bowllo, "M36 11.5h5.3q-1 8-7 8h-3q5-2 4.7-8z") +
          e4(k.bowlhi, 31.5, 10, 10, 3) +
          e4(k.rice, 31.5, 10.2, 8, 2) +
          e4(k.yolk, 29, 9.9, 2.5, 1.2),
      ) +
      g4(
        "blanket",
        p4(k.bl, "M-1 22.5Q9 19 20 22.5 32 26 45 23V41H-1z") +
          p4(k.warm, "M1.5 21.7Q9 20 17 21.7L22 41H4z") +
          l4(k.blhi, 1.4, "M-1 32Q10 28 22 31.5 33 34 45 31.5M29 24.5L27.5 41M38.5 24L38 41"),
      ) +
      g4(
        "thermometer",
        p4(k.bllo, "M-13 1H19a3.5 3.5 0 0 1 0 7H-10a5 5 0 1 1-3-7z") +
          p4(k.tube, "M-11.5-3.5H18a3.5 3.5 0 0 1 0 7H-11.5a5.1 5.1 0 1 1 0-7z") +
          c7(k.col, -15, 0, 3) +
          r6(k.col, -15, -1.4, 31.5, 2.8) +
          p4(k.mark, "M-1-3.5H.6v1.6H-1zM7-3.5h1.6v1.6H7z"),
        "translate(21.5 31.5) rotate(-13)",
      ),
  };

  PARTS[PARTS.length] = {
    names: Object.keys(big),
    draw: ({ name, theme, width }) =>
      width < 60
        ? `<svg viewBox="0 0 44 40">${small[name](P[theme][KEY[name]])}</svg>`
        : `<svg viewBox="0 0 72 64">${big[name](P[theme][KEY[name]])}</svg>`,
  };
  const KEY = {
    "shopping-centre": "mall",
    "convenience-store": "store",
    parcel: "parcel",
    haircut: "barber",
    "cooked-home": "wok",
    "street-food": "grill",
    "dinner-friends": "pan",
    gym: "gym",
    "muay-thai": "ring",
    massage: "massage",
    "ill-home": "ill",
  };
})();
const n15 = (v) => +v.toFixed(1);
const p5 = (f, d) => `<path fill="${f}" d="${d}"/>`;
const c8 = (f, x, y, q) => `<circle fill="${f}" cx="${x}" cy="${y}" r="${q}"/>`;
const e5 = (f, x, y, a, b) => `<ellipse fill="${f}" cx="${x}" cy="${y}" rx="${a}" ry="${b}"/>`;
const l5 = (f, w, d) => `<path fill="none" stroke="${f}" stroke-width="${w}" d="${d}"/>`;
const g5 = (part, s, t) => `<g data-part="${part}"${t ? ` transform="${t}"` : ""}>${s}</g>`;
const at4 = (x, y, s = 1, a = 0, flip = 1) =>
  `translate(${x} ${y})${a ? ` rotate(${a})` : ""}${s === 1 && flip === 1 ? "" : ` scale(${s * flip} ${s})`}`;
const r7 = (f, x, y, w, h) => p5(f, `M${x} ${y}h${w}v${h}h${-w}z`);
const dots5 = (f, q, xy) => xy.map(([x, y]) => c8(f, x, y, q)).join("");
// A mug a little from above, its foot at (0, 0), 10 wide and 11 high.
const mug = ([a, hi, lo], drink, t, left) =>
  g5(
    "mug",
    l5(a, 2.2, left ? "M-4-8.5q-5-.5-4.5 2.5T-4-3" : "M4-8.5q5-.5 4.5 2.5T4-3") +
      p5(a, "M-5-10v7q0 3 3 3h4q3 0 3-3v-7z") +
      p5(lo, "M2-10h3v7q0 3-3 3H.5Q2.5-4 2-10z") +
      e5(hi, 0, -10, 5, 1.9) +
      e5(drink, 0, -9.7, 3.7, 1.2),
    t,
  );
// Mint that stands in a mug, its stems at (0, 0): each leaf has a light and a dark half, and one hangs over the rim.
const sprig = (k, t) =>
  g5(
    "mint",
    [38, -20, -104]
      .map(
        (a) =>
          `<g transform="rotate(${a})">${p5(k.leafhi, "M0 0Q-5-2-4-7-3-11 0-12z") + p5(k.leaflo, "M0 0Q5-2 4-7 3-11 0-12z")}</g>`,
      )
      .join(""),
    t,
  );
// A bottle cap as a piece of the game, cream or navy as on the drivers' bench.
const cap = (k, x, y, q, navy) =>
  e5(navy ? k.navylo : k.creamlo, x, n15(y + q * 0.35), q, n15(q * 0.65)) +
  e5(navy ? k.navy : k.cream, x, y, q, n15(q * 0.62));
// One plastic shell of a linked row, the steel beam at y = 4.
const shell = (k, t) =>
  g5(
    "seat",
    p5(k.o, "M-7.5-3l-1-10.5q0-4 4-4h9q4 0 4 4L7.5-3z") +
      p5(k.ohi, "M-8.5-13.5q0-4 4-4h9q4 0 4 4-8.5-3-17 0z") +
      p5(k.olo, "M-7.7-6.5q7.7 3 15.4 0L8.2-2H-8.2z") +
      p5(k.ohi, "M-8.2-3.5q8.2 2.5 16.4 0l1.5 4h-19.4z") +
      p5(k.o, "M-9.7.5H9.7Q9.5 4 6.5 4h-13q-3 0-3.2-3.5z"),
    t,
  );
// The slip with your number in the queue, two fields as on the display above the counter. Its torn end is at y = 0.
const slipOf = (k) =>
  p5(k.sheet, "M-6-17H6V0L4-2 2 0 0-2-2 0-4-2-6 0z") +
  p5(k.ink, "M-6-17H6v3H-6zM-4-11.8h8v4.2h-8zM-4-5.8h8v1.4h-8z");
// A shoe from above, toe up, 6 wide and 11 long.
const shoe2 = (a, b, d = "") =>
  p5(a, "M-2.6 4.5Q-3.6 0-2.8-3-2-6 0-6t2.8 3q.8 3-.2 7.5-2.6 2-5.2 0z") +
  (b ? e5(b, 0, 2, 1.7, 2.7) : "") +
  d;
const pair = (one, t) =>
  g5("shoes", g5("left", one, "translate(-3.5)") + g5("right", one, "translate(3.5)"), t);
// A flip-flop from above, toe up, the strap a V.
const slip = (k) => e5(k.slip, 0, 0, 3.4, 5) + l5(k.slip2, 1.5, "M-2.7 1L0-2.8 2.7 1");
// The receiver of a phone, laid down: hang up.
const phone = (x, y, q) =>
  `M${n15(x - 3.2 * q)} ${n15(y + 1.1 * q)}q0-${n15(3 * q)} ${n15(3.2 * q)}-${n15(3 * q)}t${n15(3.2 * q)} ${n15(3 * q)}l-${n15(2 * q)} ${n15(0.3 * q)}-${n15(0.3 * q)}-${n15(1.4 * q)}h-${n15(1.8 * q)}l-${n15(0.3 * q)} ${n15(1.4 * q)}z`;
const pie = (k, x, y, q) =>
  c8(k.a, x, y, q) +
  p5(k.b, `M${x} ${y}v${-q}a${q} ${q} 0 0 1 ${q} ${q}z`) +
  p5(k.y, `M${x} ${y}h${q}a${q} ${q} 0 0 1 ${-q} ${q}z`);
// A round birthday jelly, coconut over pandan, each layer with its shaded side. Its top is the ellipse around (0, 0), 52 wide.
const layer = (f, lo, y, h) =>
  p5(f, `M-26 ${y}a26 7 0 0 0 52 0v${h}a26 7 0 0 1-52 0z`) +
  p5(lo, `M14 ${n15(y + 5.9)}a26 7 0 0 0 12-5.9v${h}a26 7 0 0 1-12 5.9z`);
// Jelly flowers that lie flat on the top of the cake.
const bloom = (k, list) =>
  g5(
    "flowers",
    list
      .map(
        ([x, y, f]) =>
          `<g transform="translate(${x} ${y}) scale(1 .62)">` +
          p5(
            f,
            "M0-6q3 2 1.5 5 4-2.5 5.5 0 0 3-4 3 2 3.5-1 4.5-2 0-2-3 0 3-2 3-3-1-1-4.5-4 0-4-3 1.5-2.5 5.5 0-1.5-3 1.5-5z",
          ) +
          c8(k.c2, 0, 0.5, 1.5) +
          "</g>",
      )
      .join(""),
  );
// Long leaves of the mango tree that hang into the picture.
const twig = (k) =>
  p5(k.leaflo, "M0-4Q-14-2-15 10-4 8 0-4zM0-4Q12 2 9 15 0 8 0-4z") +
  p5(k.leaf, "M0-4Q-9 4-7 17 1 10 0-4zM0-4Q14-5 19 5 7 7 0-4z");
const balloon = (f, hi, x, y) =>
  p5(f, `M${x} ${y}q7.5 0 7.5 8t-7.5 11.5q-7.5-3.5-7.5-11.5t7.5-8zM${x - 2} ${y + 21.5}l2-3 2 3z`) +
  p5(hi, `M${x - 1} ${y + 2.5}q-4.5 1.5-3.5 8 1.5-5 3.5-8z`);
// Thai iced tea in a clear cup, its foot at (0, 0), 16 wide and 22 high: orange below, milk and ice on top.
const iced = (k) =>
  p5(k.straw, "M1-15L5-31h3L4.5-15z") +
  p5(k.cup, "M-8-22H8L6 0H-6z") +
  p5(k.milk, "M-7-18H7L5-1H-5z") +
  p5(k.tea, "M-6.3-12q3 2 6 0t6.3 0L5-1H-5z") +
  p5(k.tealo, "M3-12.5q1.5-.5 3 .5L5-1H2z") +
  p5(k.ice, "M-5.5-19l4-1.5 1.5 4-4 1.5zM1-17l4-1 .5 4-4 .5zM-4-11l3.5-1 1 3.5-3.5 1z");
// The cactus of a colleague in its old fish tin, the foot at (0, 0), as in the profile pictures. arm: with one arm and the eye of the flower.
const cactus = (k, t, arm) =>
  g5(
    "cactus",
    (arm ? p5(k.caclo, "M3-12h2q1 0 1-1v-2q0-2 1.5-2t1.5 2v3q0 3-3 3H3z") : "") +
      p5(k.cac, "M-4-8q-1.5-12 4-12t4 12z") +
      p5(k.caclite, "M-4-8q-1.5-12 3.5-12-2.5 4-1.5 12z") +
      (arm
        ? p5(k.caclo, "M4-8Q5-18 1-20q2 5 1 12z") +
          c8(k.bloom, 0, -20.2, 2) +
          c8(k.eye, 0, -20.2, 0.8)
        : c8(k.bloom, 0, -20, 1.7)) +
      r7(k.tin, -5, -8, 10, 8) +
      r7(k.tinlo, 2.5, -8, 2.5, 8) +
      r7(k.steel, -5.4, -9.2, 10.8, 1.8) +
      p5(k.fish, "M-3.8-3.7q2.8-3 5.3-.4L3.8-5.8v4.2L1.5-3.3Q-1-.7-3.8-3.7z"),
    t,
  );
// A thick folder that stands on a seat and leans back, 26 wide, with two sheets looking out of it. The middle of its foot is at (0, 0).
const folder = (k) =>
  p5(k.foldlo, "M-12-1V-19q0-1.5 1.5-1.5h7l2 2.5H13l2.5 1.5V-2L12.5 0z") +
  p5(k.sheet2, "M-8-22.5L12-21V-8H-8z") +
  p5(k.sheet, "M-10-19.5L9.5-20.5V-8H-10z") +
  p5(k.fold, "M-12.5-15.5H12.5V-1.5Q12.5 0 11 0H-11Q-12.5 0-12.5-1.5z") +
  r7(k.foldhi, -12.5, -15.5, 25, 2);
const jelly = (k) =>
  layer(k.g, k.glo, 0, 18) +
  layer(k.side, k.creamlo, 9, 4.5) +
  layer(k.side, k.creamlo, 0, 4.5) +
  e5(k.cream, 0, 0, 26, 7);
const candles = (k, w, list) =>
  g5(
    "candles",
    list
      .map(
        ([x, y, f]) =>
          r7(f, x - w / 2, y - 13, w, 13) +
          p5(k.flame, `M${x} ${y - 23}q3.5 5 2.5 7.5-1 2.5-2.5 2.5t-2.5-2.5q-1-2.5 2.5-7.5z`) +
          e5(k.flamehi, x, y - 15.5, 1.2, 1.9),
      )
      .join(""),
  );
// The hour: twelve rooms and where their light comes from. Dark is the same place, later in the evening.
(() => {
  const PILLOW = "M-12-4q0-3 3-3 9 1.5 18 0 3 0 3 3 .8 4 0 8 0 3-3 3-9-1.5-18 0-3 0-3-3-.8-4 0-8z";
  const PAD = "M-17-9Q0-14 17-9q5 2 7 17 1 10-5 10-5 0-9-8H-10q-4 8-9 8-6 0-5-10 2-15 7-17z";
  const BODY =
    "M-4-30q-11-2-12 7-.5 7 3 12-9 6-9 16 1 18 22 18t22-18q0-10-9-16 3.5-5 3-12-1-9-12-7z";

  const P = {
    light: {
      meeting: {
        wall: "#f5dca6",
        wall2: "#ecca8c",
        frame: "#35507a",
        scr: "#fffdf4",
        a: "#f0856a",
        b: "#5bb5b5",
        y: "#ffcd5c",
        top: "#dc9a68",
        edge: "#a96a4b",
        blue: ["#2b7cb0", "#8fd0f0", "#1d5a80"],
        drink: "#5b3a3f",
        cac: "#6db05a",
        bloom: "#ff8fb0",
        shine: "#f6cfa0",
        cream: ["#fff0d4", "#fffaf0", "#e5cba4"],
        sage: ["#b7cf9e", "#d9e7c6", "#95b27f"],
        yel: ["#ffd34f", "#ffe98f", "#e5a832"],
        caclite: "#abdb80",
        tin: "#e8664c",
        tinlo: "#b93f33",
        steel: "#d5dce2",
        fish: "#fff3da",
        tea: "#cfeab2",
        leafhi: "#b4e27a",
        leaflo: "#5fa63a",
        caclo: "#4a8a2e",
        eye: "#ffe07a",
      },
      call: {
        wall: "#ffc988",
        board: "#f2b06c",
        frame: "#b9683f",
        win: "#fff3c4",
        leaf: "#6dbb72",
        leaflo: "#4fac85",
        desk: "#d0814f",
        desklit: "#efb27a",
        shade: "#a85f43",
        body: "#35507a",
        sky: "#bfe6fb",
        snow: "#ffffff",
        snowlo: "#cadff5",
        fir: "#3f8f8a",
        house: "#d8604a",
        roof: "#f6fbff",
        glow: "#ffd766",
        tile: "#e08a50",
        key: "#e9edf0",
        key2: "#a3b5c6",
        end: "#ee6350",
        btn: "#ffffff",
        btnlo: "#7d9cc6",
        melon: "#f2635a",
        rind: "#7cc47a",
        pith: "#f2f6d2",
        seed: "#4a2a3c",
        plate: "#fffaf0",
        platelo: "#e0b48c",
      },
      paper: {
        wall: "#bfe8d8",
        wall2: "#9fd6c3",
        tube: "#ffffff",
        halo: "#d8f4e8",
        glass: "#e8fbf2",
        frame: "#5fae9c",
        box: "#2d4f74",
        led: "#ffb54a",
        floor: "#8cc9b8",
        shine: "#b5e2d2",
        o: "#f59a35",
        ohi: "#ffbe5e",
        olo: "#d9771f",
        steel: "#35506e",
        fold: "#3f7fbd",
        foldhi: "#6aa6da",
        foldlo: "#2f6298",
        sheet: "#ffffff",
        sheet2: "#dfe8ee",
        ink: "#35506e",
        bind1: "#3f7fbd",
        bind2: "#ffc24f",
        bind3: "#f07a5f",
        ledge: "#fffaf0",
        ledgelo: "#d6e4d6",
        deep: "#7fc0ae",
        slot: "#9fd6c3",
        pane: "#fff1c4",
      },
      cinema: {
        wall: "#74284f",
        wall2: "#933a5f",
        dim: "#5c1e44",
        scr: "#8fe0dd",
        scr2: "#c5f3e8",
        hill: "#4fb0b8",
        planet: "#c3aeee",
        planetlo: "#9b86d6",
        ring: "#ffffff",
        seat: "#a83a55",
        seathi: "#e0707a",
        seatlo: "#7f2a48",
        w: "#fff6e4",
        wlo: "#e5cdbf",
        a: "#f07a5f",
        ahi: "#fb9c80",
        alo: "#cf5644",
        pop: "#fff0bd",
        pophi: "#fffbea",
        rim: "#fffaf0",
        poplo: "#f5cb6e",
      },
      sleep: {
        cur: "#ffd65a",
        curlo: "#f5bd3f",
        wood: "#c9784e",
        sheet: "#fff8ea",
        sheetlo: "#e6d5d3",
        pil: "#ffffff",
        pillo: "#d3daec",
        b: "#f3a6a8",
        blo: "#e39297",
        under: "#fff3e4",
        lit: "#fcc8bf",
        clock: "#8d6bc0",
        face: "#fffdf4",
        ink: "#2d4f74",
        gap: "#fffdf0",
        beam: "#ffe995",
        woodhi: "#e29a68",
        woodlit: "#f0b27e",
        underlo: "#eed3c6",
        floor: "#d98a5c",
        hollow: "#dfe5f2",
      },
      book: {
        wall: "#4c9a78",
        lit: "#8fcf8c",
        leaf: "#5fae80",
        a: "#f07a5f",
        page: "#fff9ea",
        pagelo: "#dcc49c",
        rim: "#2d4260",
        lens: "#d9f1ee",
        shade: "#2f6b56",
        line: "#cdb795",
        gap: "#2f7566",
        pageshade: "#f0dfc0",
      },
      games: {
        wall: "#ffdcae",
        cab: "#e9ae78",
        cablo: "#c98656",
        mat: "#c05f50",
        mat2: "#d98062",
        mat3: "#f2c46d",
        tv: "#3d3558",
        scr: "#a5e3f2",
        s1: "#6dbb72",
        s2: "#f0876a",
        s3: "#ffd34f",
        body: "#fffaf0",
        bodylo: "#dcc6c0",
        bodyrim: "#ffffff",
        ink: "#3d3558",
        stick: "#7d7396",
        y: "#ffc738",
        a: "#f07a5f",
        t: "#3fb0ac",
        v: "#8d84c4",
        shade: "#8f3f45",
        two: "#3fb0ac",
        twolo: "#2b8d90",
        twohi: "#8fe0d6",
        cup: "#f3f8f2",
        tea: "#f08a3c",
        tealo: "#d96a2c",
        milk: "#ffd9a6",
        ice: "#fff6e6",
        straw: "#8d84c4",
      },
      music: {
        wall: "#cf6e4b",
        lit: "#f7a872",
        floor: "#8a4a44",
        shade: "#a9523d",
        top: "#ffc568",
        tophi: "#ffdd95",
        sidelo: "#96503a",
        hole: "#4a2b38",
        ring: "#e08a3c",
        bridge: "#7a3f35",
        neck: "#5b3540",
        fret: "#c9a07c",
        string: "#fff3d6",
        guard: "#8f4a3a",
        h: "#3aa39f",
        hhi: "#7fd3c8",
        hlo: "#2b7f84",
        pad: "#2d4260",
      },
      visit: {
        wall: "#3a6ca3",
        wall2: "#4a80b6",
        frame: "#e9f0e6",
        in: "#ffdf8a",
        in2: "#fff1bd",
        inlo: "#f6bd6a",
        door: "#2f8f93",
        doorlo: "#24727c",
        knob: "#ffe08a",
        floor: "#6f8fb5",
        floorlit: "#ffe9b0",
        floorlit2: "#f0cf95",
        plant: "#5aa873",
        potc: "#f07a5f",
        lampc: "#ffffff",
        cord: "#b5743f",
        s1: "#ffffff",
        s1in: "#f2679a",
        s1lo: "#cfdae6",
        s2: "#2d4260",
        s2in: "#8a6a58",
        s3: "#f07a5f",
        s3lo: "#c9523f",
        s4: "#ffc93c",
        s4in: "#b5743f",
        s5: "#4f9f86",
        slip: "#8d84c4",
        slip2: "#cdc6f2",
      },
      bday: {
        wall: "#f9a8ae",
        glow: "#fdc3b9",
        glow2: "#ffe0c6",
        cloth: "#dd8f5f",
        leaf: "#6dbb72",
        leaflo: "#4fac85",
        b1: "#ffcf4a",
        b1hi: "#ffe79a",
        b2: "#5cbcc0",
        b2hi: "#a6e0dc",
        str: "#d9738e",
        cream: "#fffdf6",
        side: "#f9ebd8",
        creamlo: "#e9cfc0",
        g: "#93d06a",
        glo: "#6fb65c",
        c1: "#3fb0ac",
        c2: "#ffd34f",
        c3: "#8d84c4",
        c4: "#f07a5f",
        flame: "#ffb02e",
        flamehi: "#fff6c8",
        f1: "#f2679a",
        f2: "#a48fdc",
      },
      cut: {
        wall: "#33568c",
        glow: "#5674a0",
        glow2: "#a3937f",
        glow3: "#f2c27a",
        win: "#6f7fb5",
        sill: "#27426f",
        far: "#2c477c",
        table: "#c98a5c",
        tablehi: "#f0b978",
        edge: "#8a5548",
        wax: "#fff0c0",
        waxlo: "#f0c684",
        flame: "#ffb02e",
        flamehi: "#fffbe0",
        wick: "#5b3a3f",
        dish: "#5f9fb5",
        dishlo: "#3f7a96",
        fan: "#8fb8cc",
        fanlo: "#5f8cad",
        fanhi: "#f6dcae",
        blade: "#c7dbe0",
        hub: "#2d4260",
        sq: "#f9e3b0",
        sq2: "#a8683f",
        shade: "#a56b4c",
        cream: "#fffaea",
        creamlo: "#cdbfae",
        navy: "#35507e",
        navylo: "#22355c",
        cap: "#223f70",
        bulb: "#8ba3c4",
      },
      hot: {
        sky: "#ffc636",
        ring: "#ffdb5e",
        sun: "#fffdf0",
        side: "#f7cf62",
        road: "#a792a8",
        roadlo: "#8d7994",
        line: "#fff6dc",
        far: "#f0bd74",
        ice: "#3fbcc4",
        icehi: "#8fe6df",
        icelo: "#2796a8",
        frost: "#d9f8f0",
        stick: "#e9b274",
        sticklo: "#c98a50",
        drop: "#3fbcc4",
        pole: "#b08f86",
      },
    },
    dark: {
      meeting: {
        wall: "#1d4f58",
        wall2: "#173f4a",
        frame: "#1c2c50",
        scr: "#ffefc4",
        a: "#e8765a",
        b: "#459ca0",
        y: "#ffdc70",
        top: "#7d5a66",
        edge: "#35263c",
        blue: ["#3a8ec4", "#8fcdf0", "#24608c"],
        drink: "#4a2c35",
        cac: "#6fb35c",
        bloom: "#ff8fb0",
        shine: "#c29a90",
        cream: ["#e6cfae", "#f5e6cc", "#b8967a"],
        sage: ["#8fa57c", "#b3c49d", "#6f8763"],
        yel: ["#ffdc70", "#ffeda6", "#c98a3c"],
        caclite: "#a7d77f",
        tin: "#e8664c",
        tinlo: "#b93f33",
        steel: "#c3cdd6",
        fish: "#fff3da",
        tea: "#b9d79c",
        leafhi: "#a8d672",
        leaflo: "#4f9434",
        caclo: "#3f7f48",
        eye: "#ffe07a",
      },
      call: {
        eve: 1,
        wall: "#a3523f",
        board: "#8a4238",
        frame: "#5a2b33",
        win: "#2b4a80",
        leaf: "#2f7560",
        leaflo: "#215a50",
        lit: "#ffd877",
        desk: "#7a3f38",
        desklit: "#c4774a",
        shade: "#54293a",
        body: "#1c2f58",
        sky: "#b5e0f8",
        snow: "#ffffff",
        snowlo: "#bdd5f0",
        fir: "#3a8683",
        house: "#d25a46",
        roof: "#f2f8ff",
        glow: "#ffdc70",
        tile: "#b9603f",
        key: "#c3ccd6",
        key2: "#70869c",
        end: "#ee6350",
        btn: "#fff8ea",
        btnlo: "#6c8ab8",
        melon: "#e85a54",
        rind: "#5fa868",
        pith: "#dfe6bd",
        seed: "#351c30",
        plate: "#f0dfc6",
        platelo: "#9a5a48",
      },
      paper: {
        wall: "#2f6f68",
        wall2: "#25595a",
        tube: "#fff7d6",
        halo: "#4f9488",
        glass: "#ffe3a0",
        frame: "#1f4a50",
        box: "#14283f",
        led: "#ffc97a",
        floor: "#1f4c50",
        shine: "#3b7a74",
        o: "#e8872f",
        ohi: "#ffb97a",
        olo: "#b9611f",
        steel: "#16263f",
        fold: "#3b78b5",
        foldhi: "#5f9ad0",
        foldlo: "#28568a",
        sheet: "#fff8e6",
        sheet2: "#c9d4da",
        ink: "#2b4460",
        bind1: "#3b78b5",
        bind2: "#ffdc70",
        bind3: "#e06a52",
        ledge: "#e9dcc0",
        ledgelo: "#8fa798",
        deep: "#1f5a58",
        slot: "#4f9488",
        pane: "#ffe3a0",
      },
      cinema: {
        wall: "#44153a",
        wall2: "#5f2148",
        dim: "#340f30",
        scr: "#6fcfd0",
        scr2: "#a9ebe0",
        hill: "#3a96a3",
        planet: "#b094d4",
        planetlo: "#7f67b5",
        ring: "#f2fffb",
        seat: "#7c2747",
        seathi: "#c4566a",
        seatlo: "#571a38",
        w: "#fbe8d0",
        wlo: "#c9a8a4",
        a: "#ee765b",
        ahi: "#fb9c80",
        alo: "#b9463c",
        pop: "#fbe3a4",
        pophi: "#fff6d8",
        poplo: "#dfa956",
        rim: "#fff3dc",
      },
      sleep: {
        cur: "#6a3d78",
        curlo: "#552f68",
        wood: "#6b3a48",
        sheet: "#ecd6cc",
        sheetlo: "#a98a9c",
        pil: "#fff0e2",
        pillo: "#b9a3b8",
        b: "#a8566a",
        blo: "#944a60",
        under: "#e6c8ba",
        lit: "#c97a80",
        clock: "#8f70c4",
        face: "#fff6dc",
        ink: "#1f3a5a",
        gap: "#ffe3a0",
        beam: "#b0708a",
        woodhi: "#8a4f58",
        woodlit: "#b56e5c",
        underlo: "#b9929a",
        floor: "#4a2a40",
        hollow: "#d4c0cc",
      },
      book: {
        wall: "#1f5a4a",
        lit: "#6f9a56",
        leaf: "#2f6b4f",
        a: "#ee765b",
        page: "#ffedcc",
        pagelo: "#b8966f",
        rim: "#1a2a44",
        lens: "#b5d6cc",
        shade: "#0f332c",
        line: "#b3946e",
        gap: "#123d35",
        pageshade: "#dcc09a",
      },
      games: {
        wall: "#8f4b4b",
        cab: "#74393f",
        cablo: "#552a38",
        mat: "#6b2c42",
        mat2: "#85404a",
        mat3: "#b98a52",
        tv: "#1f1838",
        scr: "#7ed3e6",
        s1: "#58a874",
        s2: "#ee765b",
        s3: "#ffdc70",
        body: "#ffeed6",
        bodylo: "#b5958f",
        bodyrim: "#fff8ea",
        ink: "#2b2444",
        stick: "#65597e",
        y: "#ffd33a",
        a: "#ee765b",
        t: "#3c9fa0",
        v: "#8579c4",
        shade: "#421a33",
        two: "#3c9fa0",
        twolo: "#27777f",
        twohi: "#7fd0c8",
        cup: "#dfe6dc",
        tea: "#e67f36",
        tealo: "#bf5a2a",
        milk: "#f6cb98",
        ice: "#fff0d8",
        straw: "#8d84c4",
      },
      music: {
        wall: "#4a2350",
        lit: "#9a4470",
        floor: "#2c1636",
        shade: "#341839",
        top: "#e0904a",
        tophi: "#f2c07c",
        sidelo: "#7a4038",
        hole: "#33192a",
        ring: "#b9611f",
        bridge: "#5f2c2c",
        neck: "#3d2030",
        fret: "#a87e72",
        string: "#ffe7bd",
        guard: "#70342f",
        h: "#36989a",
        hhi: "#6cc2ba",
        hlo: "#226a74",
        pad: "#1a2a44",
      },
      visit: {
        wall: "#1c3b66",
        wall2: "#244a7a",
        frame: "#8fa9bd",
        in: "#ffd877",
        in2: "#ffecb0",
        inlo: "#e88c34",
        door: "#1f6a74",
        doorlo: "#164f5c",
        knob: "#ffdf80",
        floor: "#2d4a75",
        floorlit: "#e8c07c",
        floorlit2: "#c99a62",
        plant: "#4f9a68",
        potc: "#e06a52",
        lampc: "#fff8e0",
        cord: "#8f5430",
        s1: "#f5f0e6",
        s1in: "#e85f90",
        s1lo: "#a9b6c8",
        s2: "#1a2a44",
        s2in: "#7a5a4c",
        s3: "#ee765b",
        s3lo: "#b3483b",
        s4: "#ffdc70",
        s4in: "#945a32",
        s5: "#3f8a74",
        slip: "#8d84c4",
        slip2: "#c4bcec",
      },
      bday: {
        wall: "#7a2c50",
        glow: "#9c4257",
        glow2: "#c9685c",
        cloth: "#7f4238",
        leaf: "#3f8a5f",
        leaflo: "#2a6b56",
        b1: "#e8c85a",
        b1hi: "#f9e6a4",
        b2: "#3a8f98",
        b2hi: "#74bfba",
        str: "#c9788a",
        cream: "#fff3de",
        side: "#efd6b8",
        creamlo: "#cfa493",
        g: "#8cc062",
        glo: "#5f964c",
        c1: "#3f9ca4",
        c2: "#e59a58",
        c3: "#8d84c4",
        c4: "#ee765b",
        flame: "#ffdc70",
        flamehi: "#fffbe6",
        f1: "#ee5f92",
        f2: "#9a86d8",
      },
      cut: {
        wall: "#172a52",
        glow: "#2d4268",
        glow2: "#7a5f58",
        glow3: "#e09a52",
        win: "#1c2f5c",
        sill: "#26406c",
        far: "#0a1430",
        table: "#9a5c40",
        tablehi: "#dd9655",
        edge: "#55303a",
        wax: "#ffe9ac",
        waxlo: "#e0a660",
        flame: "#ffdc70",
        flamehi: "#fffdf0",
        wick: "#4a2c35",
        dish: "#3f7f98",
        dishlo: "#285a74",
        fan: "#5f86a5",
        fanlo: "#3a5c82",
        fanhi: "#eab87c",
        blade: "#93abbd",
        hub: "#14223f",
        sq: "#f0d09a",
        sq2: "#7c4f3e",
        shade: "#74422f",
        cream: "#fff6e0",
        creamlo: "#a7988f",
        navy: "#2f4c80",
        navylo: "#152647",
        cap: "#0c1938",
        bulb: "#5d7498",
      },
      hot: {
        eve: 1,
        sky: "#a8385f",
        ring: "#d4504e",
        sun: "#ff8a38",
        side: "#7d2f62",
        road: "#4a2d5e",
        roadlo: "#38214c",
        line: "#f5cdb4",
        far: "#8f3a6c",
        ice: "#3ab4be",
        icehi: "#86ded8",
        icelo: "#1f8496",
        frost: "#cdf2ea",
        stick: "#e0a465",
        sticklo: "#b0703f",
        drop: "#3ab4be",
        pole: "#56204c",
      },
    },
  };

  const LOLLY =
    "M-11-8q0-12 11-12 4 0 6 2-2 4 1 5.5 3 1 4 4.5V17q0 3-2 3v7q0 3-2 3t-2.5-3v-4q0-3-2.5-3T-3 20v1q0 2-2 2t-2-2-2-3q-2-.5-2-3z";

  const padOf = (k) =>
    p5(k.bodylo, PAD) +
    p5(k.body, "M-17-9Q0-14 17-9q4 2 6 14-1 8-5 8-4 0-8-7H-10q-4 7-8 7-4 0-5-8 2-12 6-14z") +
    p5(k.bodyrim, "M-17-9Q0-14 17-9q2 1 3 3Q0-11-20-6q1-2 3-3z") +
    p5(k.ink, "M-14-6.5h4v3.5h3.5v4H-10v3.5h-4V1h-3.5v-4h3.5z");
  const padBig = (k) =>
    padOf(k) +
    c8(k.ink, -4.5, 3.5, 3.5) +
    c8(k.stick, -4.5, 2.9, 2.3) +
    c8(k.ink, 5.5, 3.5, 3.5) +
    c8(k.stick, 5.5, 2.9, 2.3) +
    c8(k.y, 13, -6, 1.8) +
    c8(k.a, 17, -2.5, 1.8) +
    c8(k.t, 9, -2.5, 1.8) +
    c8(k.v, 13, 1, 1.8);
  const padSmall = (k) =>
    padOf(k) +
    c8(k.ink, 2, 3, 3.8) +
    c8(k.y, 12, -6, 2.4) +
    c8(k.a, 17, -1.5, 2.4) +
    c8(k.t, 11.5, 1.5, 2.4);
  // The second controller, seen from above like the first.
  const padTwo = (k) =>
    p5(k.twolo, PAD) +
    p5(k.two, "M-17-9Q0-14 17-9q4 2 6 14-1 8-5 8-4 0-8-7H-10q-4 7-8 7-4 0-5-8 2-12 6-14z") +
    p5(k.twohi, "M-17-9Q0-14 17-9q2 1 3 3Q0-11-20-6q1-2 3-3z") +
    p5(k.ink, "M-14-6h4v4h4v4h-4v4h-4V2h-4v-4h4z") +
    c8(k.ink, 11, -4, 2.5) +
    c8(k.ink, 14, 2, 2.5);
  // A simple game on a screen of which one sees the lower edge: ground, blocks, things to collect.

  const big = {
    // eleven, and nobody has looked at the clock yet
    meeting: (k) =>
      r7(k.wall, 0, 0, 72, 64) +
      r7(k.wall2, 0, 26, 72, 9) +
      g5(
        "screen",
        r7(k.frame, 9, -2, 54, 28) +
          r7(k.scr, 11, -2, 50, 26) +
          pie(k, 25, 12, 9) +
          r7(k.b, 40, 4, 16, 3) +
          r7(k.a, 40, 9, 10, 3) +
          r7(k.y, 40, 14, 14, 3),
      ) +
      p5(k.edge, "M20 31h32l40 37H-20z") +
      p5(k.top, "M20 30h32l38 34H-18z") +
      p5(k.shine, "M24 30h24l7 13H17z") +
      mug(k.sage, k.drink, at4(23, 44, 1.1)) +
      mug(k.yel, k.drink, at4(52, 44, 1.1)) +
      cactus(k, at4(37, 58, 1.2), 1) +
      mug(k.blue, k.tea, at4(15, 62, 1.75), 1) +
      sprig(k, "translate(12 46) scale(.7)") +
      mug(k.cream, k.drink, at4(58, 62, 1.75)),

    // half past nine here, and there it has just snowed
    "video-call": (k) =>
      r7(k.wall, 0, 0, 72, 64) +
      p5(k.board, "M50 12h6v2h-6zM50 24h6v2h-6zM50 36h22v2H50z") +
      g5(
        "window",
        r7(k.frame, 56, -1, 16, 35) +
          r7(k.win, 59, -1, 13, 32) +
          (k.eve ? p5(k.lit, "M60 21h2v3h-2zM66 25h2v3h-2z") : "") +
          p5(k.leaf, "M75-3Q60 0 60 19l5-2v4l9-5V0z") +
          p5(k.leaflo, "M75-1Q66 6 65 21l9-5V0z"),
      ) +
      r7(k.desk, 0, 43, 72, 21) +
      p5(k.desklit, "M0 47h56l16 9v8H0z") +
      p5(k.shade, "M7 62L66 56l6 4v4H6z") +
      g5(
        "laptop",
        p5(k.body, "M1 3q0-3 3-2.7l47 4.2q3 .3 3 3.3V43L1 47z") +
          p5(k.sky, "M4 4l47 4v31L4 43z") +
          p5(k.snowlo, "M4 23q12-7 22-1 12-6 25 1v16L4 43z") +
          p5(k.snow, "M4 28q14-5 24 0 12-4 23 0v11L4 43z") +
          p5(k.fir, "M10 8l5 10h-2.5l3.5 7h-4v4H8v-4H4v-1l2.5-6H5z") +
          p5(k.house, "M18 20h12v10H18z") +
          p5(k.roof, "M15.5 21l8.5-9 8.5 9v2h-17z") +
          r7(k.glow, 20, 23.5, 3.5, 4) +
          g5(
            "you",
            p5(k.btn, "M33.5 8l16 1.3V23.5l-16-.6z") +
              p5(k.tile, "M35 9.6l13 1.1V22l-13-.5z") +
              p5(k.glow, "M39 11.8h3.5l1.7 3.5h-7z") +
              r7(k.glow, 40.2, 15, 1.2, 6.7) +
              p5(k.leaf, "M46 21.9q-3.5-3-2-7.5 3.5 2.5 2 7.5z"),
          ) +
          c8(k.btnlo, 13, 37.5, 2.5) +
          c8(k.btnlo, 20.3, 37, 2.5) +
          g5(
            "hang-up",
            p5(
              k.end,
              "M26 32.7l10-.9q2-.1 2 1.8v3.6q0 1.9-2 2.1l-10 .8q-2 .1-2-1.8v-3.6q0-1.9 2-2z",
            ) + p5(k.btn, phone(31, 36.3, 0.95)),
          ),
      ) +
      p5(k.key, "M1 47l53-4 13 12-62 6z") +
      p5(k.key2, "M8 49l43-3.3 7 5.3-46 4z") +
      g5(
        "melon",
        e5(k.platelo, 62, 57.5, 12, 4) +
          e5(k.plate, 62, 56, 12, 4) +
          p5(k.melon, "M54 53l9.5-15 8.5 16z") +
          p5(k.pith, "M53.5 53l18.5 2v4l-18-2z") +
          p5(k.rind, "M53.5 54.5L72 56.5v2.5l-18-2z") +
          p5(k.seed, "M58.5 49.5h1.5v2.5h-1.5zM64.5 50.5h1.5v2.5h-1.5zM62.5 44h1.3v2.5h-1.3z"),
      ),

    // a quarter to eleven, and eighty people are before you
    paperwork: (k) =>
      r7(k.wall, 0, 0, 72, 64) +
      r7(k.halo, 0, 0, 72, 5) +
      p5(k.tube, "M4 0h24l-2 2H1zM44 0h24l2 2H43z") +
      g5(
        "counter",
        r7(k.frame, 2, 5, 44, 22) +
          r7(k.glass, 4, 7, 40, 20) +
          p5(k.bind1, "M7 9h4v8H7zM19 9h3v8h-3zM31 9h4v8h-4z") +
          p5(k.bind2, "M11 10h3v7h-3zM27 9h4v8h-4z") +
          p5(k.bind3, "M14 9h4v8h-4zM35 10h3v7h-3z") +
          r7(k.frame, 4, 17, 40, 1.5) +
          p5(k.deep, "M18 27v-3q0-4 6-4t6 4v3z") +
          r7(k.ledge, 0, 26, 48, 3) +
          r7(k.ledgelo, 0, 29, 48, 2) +
          r7(k.frame, 2, 31, 44, 8),
      ) +
      g5(
        "display",
        r7(k.steel, 58, 0, 2, 8) +
          r7(k.box, 50, 7, 18, 9) +
          p5(k.led, "M53 9.5h5v4h-5zM60 9.5h5v4h-5z"),
      ) +
      r7(k.wall2, 46, 34, 26, 6) +
      r7(k.floor, 0, 39, 72, 25) +
      p5(k.shine, "M0 46h20l-6 6H0zM30 56h30l-6 8H20z") +
      p5(k.steel, "M-2 45L72 56v4L-2 47zM10 46h3v10h-3zM31 50h4v14h-4zM66 55h4.5v9H66z") +
      shell(k, at4(4, 42, 0.8)) +
      shell(k, at4(23, 45.5, 1.05)) +
      shell(k, at4(51, 51, 1.45)) +
      g5(
        "folder",
        folder(k) + r7(k.sheet, -7, -11.5, 12, 6) + r7(k.ink, -5, -9.5, 8, 1.8),
        "translate(53 51) rotate(5)",
      ) +
      g5("ticket", slipOf(k), "translate(39.5 57) rotate(-9)"),

    // a quarter past eight, the film has begun
    cinema: (k) =>
      r7(k.wall, 0, 0, 72, 64) +
      p5(k.wall2, "M6 0h66v40H0z") +
      p5(k.scr, "M12 3h60v28q-30-4-60 0z") +
      p5(k.scr2, "M12 3h34L24 29.7 12 31z") +
      p5(k.hill, "M12 31q8-9 18-5 9-7 20-2 12-6 22-1v8q-30-4-60 0z") +
      g5(
        "planet",
        c8(k.planet, 58, 13, 6.5) +
          p5(k.planetlo, "M62 8q5 5 0 10-3 2.5-6 1.2 7-3 6-11.2z") +
          p5(k.ring, "M47.5 17q11 2.5 21-9-8 14-21 9z"),
      ) +
      p5(
        k.seatlo,
        "M0 44V38q0-4 4-4h6q4 0 4 4 0-4 4-4h6q4 0 4 4v0q0-4 4-4h6q4 0 4 4 0-4 4-4h6q4 0 4 4 0-4 4-4h6q4 0 4 4v8H0z",
      ) +
      p5(k.dim, "M0 48q0-5 5-5h67v21H0z") +
      p5(k.seat, "M44 64V51q0-7 7-7h17q7 0 7 7v13z") +
      p5(k.seathi, "M44 51q0-7 7-7h17q4 0 6 2v2q-2-2-6-2H51q-5 0-7 7z") +
      p5(k.seat, "M-6 64V51q0-7 7-7h3q7 0 7 7v13z") +
      p5(k.seathi, "M0 44h4q7 0 7 7v2q-2-7-7-7H0z") +
      g5(
        "popcorn",
        dots5(k.poplo, 4.5, [
          [15, 24],
          [39, 24],
          [27, 23],
        ]) +
          dots5(k.pop, 4.8, [
            [18, 20],
            [26, 16],
            [34, 19],
            [21, 25],
            [33, 25],
          ]) +
          dots5(k.pophi, 3, [
            [17, 18.5],
            [25, 13.5],
            [34, 16.5],
            [28, 21],
            [21, 23.5],
            [37, 23],
          ]) +
          dots5(k.poplo, 1.3, [
            [22, 19],
            [31, 17],
            [26, 24],
            [35, 21.5],
          ]) +
          p5(k.w, "M10 27h34l-4 40H14z") +
          p5(k.a, "M10 27h6.8l1.6 40H14zM23.6 27h6.8l-.8 40h-4.8zM37.2 27H44l-4 40h-4.4z") +
          p5(k.wlo, "M30.4 27h6.8l-1.6 40h-6z") +
          p5(k.alo, "M37.2 27H44l-4 40h-4.4z") +
          p5(k.ahi, "M10 27h6.8l.3 5h-6.6z") +
          p5(k.rim, "M9 25.5h36v3H9z"),
      ) +
      g5("one", c8(k.pop, 60, 42, 2.8) + c8(k.pophi, 58.5, 41, 1.8) + c8(k.poplo, 62, 43, 1.2)),

    // a quarter to twelve
    "slept-in": (k) =>
      r7(k.cur, 0, 0, 72, 40) +
      r7(k.floor, 0, 40, 8, 24) +
      p5(
        k.curlo,
        "M5 0h5l-1 40H3zM17 0h4l1 40h-6zM29 0h5l-2 40h-5zM57 0h4l3 40h-6zM67 0h5v40h-4z",
      ) +
      p5(k.beam, "M43 0l-4 40h-7q8-20 7-40zM51 0h3q3 20 3 40h-4q1-20-2-40z") +
      g5("gap", p5(k.gap, "M43 0h8q3 20 2 40H39q5-20 4-40z")) +
      p5(k.wood, "M4 64V27q0-5 5-5h65v42z") +
      p5(k.woodhi, "M4 27q0-5 5-5h65v3.5H9q-4 0-5 4z") +
      p5(k.woodlit, "M38.5 22h14.5l-3 16H34z") +
      p5(k.sheet, "M7 38h67v28H0z") +
      p5(k.sheetlo, "M7 38h67v4H6z") +
      g5(
        "clock",
        p5(k.clock, "M-12-4.5a6 6 0 0 1 8.5-8.3zM12-4.5a6 6 0 0 0-8.5-8.3zM-1.5-13.5h3v4h-3z") +
          c8(k.clock, 0, 0, 10.3) +
          c8(k.face, 0, 0, 7.7) +
          l5(k.ink, 2, "M0-5V1M1 0H-5"),
        at4(41, 32.5, 1, -12),
      ) +
      g5("pillow", p5(k.pil, PILLOW) + e5(k.hollow, 0, 0.3, 7.5, 3.5), at4(18, 35, 1.15, 4)) +
      g5(
        "pillow-2",
        p5(k.pil, PILLOW) + p5(k.pillo, "M-12 1q12 3.5 24-1v4q0 3-3 3-9-1.5-18 0-3 0-3-3z"),
        at4(62, 34.5, 1.15, -8),
      ) +
      g5(
        "blanket",
        r7(k.b, -2, 48, 76, 18) +
          p5(k.lit, "M40 49h14l-7 17H30z") +
          p5(k.blo, "M14 52q3 7 0 14H9.5q4-7 4.5-14zM62 52q0 7 5 14h-5q-3-7 0-14z") +
          p5(k.underlo, "M-2 48h76v4.5Q40 49-2 54z") +
          p5(k.under, "M-2 44.5Q22 41.5 42 43.5T74 43v7.5Q40 47.5-2 52z"),
      ),

    // four, and the chapter was not over
    book: (k) =>
      r7(k.wall, 0, 0, 72, 64) +
      g5(
        "sun",
        p5(k.lit, "M0 8L20 0h20L0 26zM72 20v24L44 64H20zM58 0h14v8z") +
          p5(k.leaf, "M2 8q8-1 10 7-8 1-10-7zM60 42q9-2 11 6-9 2-11-6zM48 56q8 0 9 7-8 1-9-7z"),
      ) +
      p5(k.gap, "M12 0h1.5L8 64H6zM35 0h1.5v64h-2zM59 0h1.5L67 64h-2z") +
      g5(
        "book",
        p5(k.shade, "M3 56L9 14l59 2 6 41q-3 4-8 4H8q-4-1-5-5z") +
          p5(k.a, "M1 52L8 12q.300-2 2.3-2h51.4q2 0 2.3 2l7 40q.300 4-3.5 4h-63q-3.8 0-3.5-4z") +
          p5(k.pagelo, "M4 51l7-39.5q14-4.5 25 1.5 11-6 25-1.5L68 51q-16-5-32 2-16-7-32-2z") +
          p5(
            k.page,
            "M6 47.5L12.5 11Q26 6.5 36 12.5V49Q21 42.5 6 47.5zM66 47.5L59.5 11Q46 6.5 36 12.5V49q15-6.5 30-1.5z",
          ) +
          p5(
            k.pageshade,
            "M36 12.5q-2-1.5-5-2.2l2 35.5q2 1.2 3 3.2zM36 13l24 0 4.5 26Q48 37 36 49z",
          ) +
          l5(
            k.line,
            1.6,
            "M16 17.5q7-2.5 12-.5M15 23q8-2.5 13-.5M14 28.5q8-2.5 13.5-.5M13 34q5-2 9-1.5",
          ) +
          g5(
            "leaf",
            p5(k.page, "M36 12.5Q40 0 56 0l6 31Q46 33 36 49z") +
              p5(k.pageshade, "M56 0q6-.500 7.5 3l4.5 24q-1 3.5-6 4z") +
              l5(k.line, 1.6, "M43 11q6-4.5 12-5M43.5 17q6-4.5 12.5-5M44 23q6-4.5 13-5"),
          ),
        "rotate(-4 36 34)",
      ) +
      g5(
        "glasses",
        c8(k.lens, 13, 50, 5.3) +
          c8(k.lens, 27, 48.5, 5.3) +
          l5(
            k.rim,
            1.9,
            "M7.7 50a5.3 5.3 0 1 0 10.6 0a5.3 5.3 0 1 0-10.6 0M21.7 48.5a5.3 5.3 0 1 0 10.6 0a5.3 5.3 0 1 0-10.6 0M18 48.5q1.8-1.7 4-.5",
          ),
      ),

    // half past eleven, one more round
    games: (k) =>
      r7(k.wall, 0, 0, 72, 64) +
      r7(k.cab, 0, 13, 72, 5) +
      r7(k.cablo, 0, 16, 72, 2) +
      r7(k.mat, 0, 18, 72, 46) +
      r7(k.mat2, 0, 24, 72, 3) +
      r7(k.mat2, 0, 41, 72, 4) +
      r7(k.mat2, 0, 57, 72, 5) +
      l5(k.mat3, 1, "M0 20.5h72M0 32h72M0 48h72") +
      g5(
        "screen",
        r7(k.tv, 3, -2, 48, 18) +
          r7(k.scr, 6, -2, 42, 15) +
          p5(k.s1, "M6 9h16v4H6zM28 9h20v4H28z") +
          p5(k.s2, "M32 3h8v2.5h-8zM10 5h4v4h-4z") +
          p5(k.s3, "M20 2h3v3h-3zM25 2h3v3h-3zM43 5h3v3h-3z"),
      ) +
      e5(k.shade, 46, 35.5, 13.5, 3) +
      g5("second", padTwo(k), at4(45, 28.5, 0.52, 8)) +
      e5(k.shade, 60, 42.5, 9, 2.5) +
      g5("tea", iced(k), at4(63, 43, 0.98)) +
      e5(k.shade, 27, 59, 22, 4.5) +
      g5("controller", padBig(k), at4(25, 47, 1, -12)),

    // twenty past six, the last sun comes in flat
    music: (k) =>
      r7(k.wall, 0, 0, 72, 64) +
      p5(
        k.lit,
        "M2 4l24-4v22L2 27zM30 0h26v17l-26 4.5zM2 31l24-4.5v24L2 54zM30 25.5L56 21v25l-26 4z",
      ) +
      r7(k.floor, 0, 54, 72, 10) +
      g5(
        "headphones",
        e5(k.shade, 61, 58, 11, 2) +
          p5(k.hlo, "M51 49q-2-18 10-18t10 18h-3q1-15-7-15t-7 15z") +
          e5(k.h, 53, 51, 4, 6.5) +
          e5(k.h, 69, 51, 4, 6.5) +
          e5(k.pad, 55.5, 51, 2.6, 5.5) +
          e5(k.pad, 66.5, 51, 2.6, 5.5) +
          p5(k.hhi, "M53 32.8q8-4 15.5 1-8-3.5-15.5-1z"),
      ) +
      g5(
        "guitar",
        p5(k.shade, "M4-26q9 0 15 9l7 24q0 18-20 20L-10 8z") +
          r7(k.neck, -3, -66, 6, 50) +
          p5(k.sidelo, "M-1-29q14-3 18 7 1 7-2 12 9 7 8 17Q21 26 3 26q-20 0-23-18l8-16z") +
          p5(k.top, BODY) +
          p5(k.tophi, "M-4-30q-11-2-12 7-.5 7 3 12-9 6-9 16l2 7Q-19-4-9-10q-5-9-3-15 2-4 8-5z") +
          c8(k.ring, 0, -9, 7.3) +
          c8(k.hole, 0, -9, 5.5) +
          p5(k.guard, "M6-4q5 1 6 7-5 2-8-1-2-3-1-5z") +
          r7(k.neck, -3, -36, 6, 21) +
          r7(k.bridge, -8, 7, 16, 3.5) +
          l5(k.string, 0.8, "M-1.8-66V8M0-66V8M1.8-66V8") +
          p5(k.fret, "M-3-27h6v1h-6zM-3-33h6v1h-6zM-3-40h6v1h-6zM-3-48h6v1h-6z"),
        at4(25, 40, 1, 24),
      ),

    // a quarter past seven, everybody is inside already
    visit: (k) =>
      r7(k.wall, 0, 0, 72, 64) +
      p5(k.wall2, "M0 0h20v42H0z") +
      r7(k.floor, 0, 42, 72, 22) +
      r7(k.frame, 20, -2, 32, 44) +
      r7(k.in, 23, -2, 26, 44) +
      r7(k.in2, 23, -2, 15, 44) +
      p5(k.inlo, "M23 34h26v8H23z") +
      g5("lamp", r7(k.cord, 32, -2, 1.3, 8) + p5(k.lampc, "M26 13q0-7 6.5-7t6.5 7z")) +
      p5(k.plant, "M44 30q-7-4-5-12 6 3 5 12zM44 30q-1-9 4-12 2 7-4 12zM44 31q-9 0-9-6 7 0 9 6z") +
      p5(k.potc, "M40 30h8l-1.5 7h-5z") +
      g5(
        "door",
        p5(k.door, "M52-2l13 4v46l-13-6z") +
          p5(k.doorlo, "M54.5 3l8 2.5v14l-8-2zM54.5 22l8 2v16l-8-3z") +
          c8(k.knob, 62.5, 23, 1.5),
      ) +
      p5(k.floorlit2, "M21 42h30l16 22H6z") +
      p5(k.floorlit, "M24 42h24l12 22H12z") +
      pair(shoe2(k.s2, k.s2in), at4(29, 46.5, 0.8)) +
      pair(shoe2(k.s4, k.s4in), at4(44, 46, 0.62, 8)) +
      pair(shoe2(k.s1, k.s1in, r7(k.s1lo, -2, -3, 4, 1)), at4(40, 57, 1, -4)) +
      pair(shoe2(k.s3, "", l5(k.s3lo, 1.6, "M-2.8-2.5h5.6M-3 1.5h6")), at4(24, 57, 0.95, 7)) +
      pair(shoe2(k.s5, k.s2), at4(55, 55.5, 0.9, -10)) +
      g5(
        "slippers",
        g5("left", slip(k), at4(5.5, 50, 1, 14)) + g5("right", slip(k), at4(11, 55, 1, -28)),
      ),

    // a quarter to eight, under the mango tree
    birthday: (k) =>
      r7(k.wall, 0, 0, 72, 64) +
      p5(k.glow, "M20 0h36l14 49H2z") +
      p5(k.glow2, "M28 0h18l10 49H14z") +
      r7(k.cloth, 0, 49, 72, 15) +
      g5("twig", twig(k), "translate(9 1)") +
      g5(
        "balloons",
        l5(k.str, 1.2, "M58 14q-4 12 1 26M66 26q-3 12 1 24") +
          balloon(k.b2, k.b2hi, 58, -5) +
          balloon(k.b1, k.b1hi, 65, 7),
      ) +
      g5(
        "leaf",
        p5(k.leaf, "M-4 54Q12 46 40 49 62 46 78 53L74 61Q40 66-2 63z") +
          p5(k.leaflo, "M-4 55Q36 53 78 55L74 61Q40 66-2 63z"),
      ) +
      g5("cake", jelly(k), "translate(34 35.5)") +
      candles(k, 3, [
        [18, 34, k.c1],
        [26, 32, k.c4],
        [34, 34, k.c2],
        [42, 32, k.c3],
        [50, 34, k.c1],
      ]) +
      bloom(k, [
        [21.5, 37.3, k.f2],
        [34, 38, k.f1],
        [46.5, 37.3, k.f2],
      ]),

    // half past nine. The whole street is out.
    "power-cut": (k) =>
      r7(k.wall, 0, 0, 72, 64) +
      c8(k.glow, 44, 24, 33) +
      c8(k.glow2, 46, 23, 20) +
      c8(k.glow3, 47, 22, 11) +
      r7(k.sill, 59, 1, 14, 27) +
      r7(k.win, 61, 3, 12, 23) +
      p5(k.far, "M61 13h6V8h6v18H61z") +
      g5("lamp", c8(k.bulb, 31, 10, 3) + p5(k.cap, "M30-1h2v4q7 1 7 7H23q0-6 7-7z")) +
      g5(
        "fan",
        r7(k.fanlo, 12, 30, 3, 34) +
          c8(k.fan, 13, 20, 12.5) +
          c8(k.wall, 13, 20, 10.8) +
          p5(
            k.blade,
            "M13 20q-9-2-7-8 6-2 7 8zM13 20q6-7 10-2 0 6-10 2zM13 20q3 9-3 10-5-4 3-10z",
          ) +
          l5(k.fanhi, 1.8, "M17 8.5q8 3 8 11.5t-8 11.5") +
          c8(k.hub, 13, 20, 2.8),
      ) +
      e5(k.edge, 38, 58, 42, 15) +
      e5(k.table, 38, 55.5, 42, 15) +
      e5(k.tablehi, 44, 52, 26, 9) +
      g5(
        "board",
        p5(k.edge, "M9 45l23-1 8 17L1 63z") +
          p5(k.sq, "M9 46l22-1 7 15-35 1z") +
          p5(
            k.sq2,
            "M7.5 50l6.5-.5L13 54l-7.5.5zM14.5 46h5.5v3.5h-6zM13 54l7.5-.5v7L12 61zM20 49.5l6.5-.5 1 4.5h-7zM25.5 45.5H31l2 3.5h-6.5zM27.5 53.5H35l3 6-8.5.5z",
          ),
      ) +
      cap(k, 17, 47, 3, 1) +
      cap(k, 29, 47, 3, 1) +
      cap(k, 24, 51, 3.5, 1) +
      cap(k, 10, 52, 3.5) +
      cap(k, 17, 57, 4) +
      cap(k, 32, 56, 4) +
      g5(
        "candle",
        e5(k.shade, 53, 55, 11, 4) +
          e5(k.dishlo, 50, 53, 11, 4) +
          e5(k.dish, 50, 51.5, 11, 4) +
          p5(k.wax, "M45 31q5-2 10 0v20q-5 2.5-10 0z") +
          p5(k.waxlo, "M52 30.5l3 .5v20q-2 1.2-4 1.5 2-10 1-22z") +
          r7(k.wick, 49, 28, 2, 3) +
          g5(
            "flame",
            p5(k.flame, "M50 10q7 9 5.5 14-1.5 4.5-5.5 4.5t-5.5-4.5Q43 19 50 10z") +
              p5(k.flamehi, "M50 17q3.5 5 2.7 7.5-.7 2.5-2.7 2.5t-2.7-2.5Q46.5 22 50 17z"),
          ),
      ),

    // half past one
    "very-hot": (k) =>
      r7(k.sky, 0, 0, 72, 64) +
      c8(k.ring, 50, 17, 27) +
      c8(k.sun, 50, 17, 18) +
      (k.eve ? p5(k.ring, "M30 21h42v2.5H30z") + p5(k.sky, "M26 27h46v3H26z") : "") +
      p5(k.far, "M0 36V24h7v5h7v7zM54 36v-4h5v-4h6v8z") +
      g5(
        "wires",
        l5(k.pole, 1.2, "M42-2q12 9 21 9t12-5M40 2q12 10 23 10t12-4") +
          p5(k.pole, "M62 1h3l.5 35h-4zM57 6h13v2H57zM58 11h11v2H58z"),
      ) +
      r7(k.side, 0, 35, 72, 29) +
      p5(k.road, "M44 35h9l19 29H8z") +
      p5(k.roadlo, "M49 35h4l19 29H54z") +
      p5(k.ring, "M43.5 36q5-1 10 0l1 1.2H43zM41.5 38.5q7-1 14.5.3l.7 1.2q-8-.8-16 0z") +
      p5(k.line, "M47 42.5h2.5l-.5 3.5h-3.3zM45 49h4l-1 5.5h-5zM42 57.5h5.5l-1 7h-8z") +
      g5(
        "lolly",
        p5(k.stick, "M-3 18h6v30h-6z") +
          p5(k.sticklo, "M1 18h2v30H1z") +
          p5(k.ice, LOLLY) +
          p5(k.icelo, "M5-10q5 0 6 2.5V17q0 3-2 3v7q0 3-2 3-2.5 0-2.5-4 1.5-16 .5-36z") +
          p5(k.icehi, "M-11-8q0-12 11-12-7 3-7 13v25q-4 0-4-3z") +
          p5(k.frost, "M6-18q-2 4 1 5.5 3 1 4 4.5-7 0-8-4-.5-4 3-6z") +
          p5(k.icelo, "M-3.5-9q0-1.5 1.5-1.5T-.5-9v18q0 1.5-1.5 1.5T-3.5 9z"),
        at4(27, 23, 1.05, 9),
      ) +
      g5("drops", p5(k.drop, "M32 51q3 4 0 6-3-2 0-6zM17.5 46q2.5 3.5 0 5.2-2.5-1.7 0-5.2z")),
  };

  const small = {
    meeting: (k) =>
      r7(k.wall, 0, 0, 44, 40) +
      g5(
        "screen",
        r7(k.frame, 5, -2, 34, 18.5) +
          r7(k.scr, 6.5, -2, 31, 17) +
          pie(k, 15, 7.5, 5.7) +
          r7(k.b, 24, 3, 10, 3) +
          r7(k.a, 24, 8.5, 6.5, 3),
      ) +
      p5(k.edge, "M12 19.5h20l26 24H-14z") +
      p5(k.top, "M12 18.5h20l24 22H-12z") +
      p5(k.shine, "M14.5 18.5h15l4 8h-23z") +
      mug(k.sage, k.drink, at4(13, 26.5, 0.74), 1) +
      mug(k.yel, k.drink, at4(31, 26.5, 0.74)) +
      cactus(k, at4(22, 37, 0.92)) +
      mug(k.blue, k.tea, at4(9.5, 38.5, 1.15), 1) +
      mug(k.cream, k.drink, at4(34.5, 38.5, 1.15)),

    "video-call": (k) =>
      r7(k.wall, 0, 0, 44, 40) +
      g5(
        "window",
        r7(k.frame, 35.5, -1, 9, 22) +
          r7(k.win, 37.5, -1, 7, 20) +
          p5(k.leaf, "M46-2Q37 1 38 13l3-1 0 2.5Q46 12 47 4z") +
          p5(k.leaflo, "M46-1Q41 5 41 14.5 46 12 47 4z"),
      ) +
      r7(k.desk, 0, 27, 44, 13) +
      p5(k.desklit, "M0 29h34l10 6v5H0z") +
      g5(
        "laptop",
        p5(k.body, "M0 2q0-2 2-1.8L32 3q2 .2 2 2v22L0 29.5z") +
          p5(k.sky, "M2 2.5L32 5v19.5L2 27z") +
          p5(k.snow, "M2 16q8-4 15-1 8-3 15-1v10.5L2 27z") +
          p5(k.fir, "M5 4.5l3 6H6.9l1.8 4.3H6.3v3H3.8v-3H2v-1.5l1.3-2.8H2z") +
          r7(k.house, 10, 13, 7, 5.5) +
          p5(k.roof, "M8 13.8L13.5 8l5.5 5.8v1.4H8z") +
          r7(k.glow, 11.5, 15.5, 2.5, 2.2) +
          g5(
            "you",
            p5(
              k.btn,
              "M17.2 4.7l12.4 1q1.4.2 1.4 1.6v9.5q0 1.5-1.5 1.5H17.1q-1.5 0-1.5-1.5V6.2q0-1.6 1.6-1.5z",
            ) +
              p5(k.tile, "M17.8 6.3l10.8.9q.8.1.8.9v7.8q0 .8-.8.8H18q-.8 0-.8-.8V6.9q0-.7.6-.6z") +
              p5(k.glow, "M20 8.2h3.8l1.7 3.8h-7.2z") +
              r7(k.glow, 21.2, 11.5, 1.4, 5.2) +
              p5(k.leaf, "M27.5 16.7q-3.3-2.5-2-6.2 3.7 2 2 6.2z"),
            "translate(6.2 1) scale(.8)",
          ) +
          c8(k.key2, 6.2, 22.6, 2.3) +
          c8(k.key2, 12, 22.3, 2.3) +
          g5(
            "hang-up",
            p5(
              k.end,
              "M17.6 19.2l9.8-.5q1.7 0 1.7 1.6v2.6q0 1.6-1.7 1.7l-9.8.6q-1.7.1-1.7-1.6V20.9q0-1.6 1.7-1.7z",
            ) + p5(k.btn, phone(22.5, 22.4, 1.15)),
          ),
      ) +
      p5(k.key, "M0 29.5L34 27l8 7.5L3 38z") +
      p5(k.key2, "M4 31l27-2 4.5 3.3L7 34.8z") +
      g5(
        "melon",
        e5(k.plate, 37.5, 35.5, 7.5, 2.7) +
          p5(k.melon, "M32.5 33.3l6-9.8 5.5 10.5z") +
          p5(k.rind, "M32 33.3l12 .9v2.3l-11-.9z") +
          p5(k.seed, "M35 30.7h1.3v1.8H35zM39 31h1.3v1.8H39zM37.8 27h1.2v1.8h-1.2z"),
      ),

    paperwork: (k) =>
      r7(k.wall, 0, 0, 44, 40) +
      g5(
        "counter",
        r7(k.frame, 1, -1, 23, 17) +
          r7(k.pane, 3, 1, 19, 15) +
          p5(k.tube, "M6 1h6L3 12V5zM15 1h3L5 16H3z") +
          p5(k.slot, "M6 15.5v-3Q6 8 12.5 8T19 12.5v3z") +
          p5(k.deep, "M7.5 15.5v-2.7q0-3.3 5-3.3t5 3.3v2.7z") +
          r7(k.ledge, 0, 14.5, 29, 2.5) +
          r7(k.frame, 1, 17, 27, 6),
      ) +
      g5(
        "display",
        r7(k.steel, 34.5, 0, 1.5, 3) +
          r7(k.box, 27, 2.5, 16.5, 9.5) +
          p5(k.led, "M29.5 5h5v4.5h-5zM36.5 5h5v4.5h-5z"),
      ) +
      r7(k.floor, 0, 23, 44, 17) +
      p5(k.shine, "M0 29h12l-4 4H0z") +
      p5(k.steel, "M-1 28l45 7.5v2.5L-1 30zM11.5 31.5H14V40h-2.5zM41 35h3v5h-3z") +
      shell(k, at4(0, 27, 0.6)) +
      shell(k, at4(12.5, 29, 0.75)) +
      shell(k, at4(31, 32, 1.05)) +
      g5(
        "folder",
        folder(k) + r7(k.sheet, -4, -11.5, 11, 6),
        "translate(32.3 32.5) rotate(5) scale(.74)",
      ) +
      g5("ticket", slipOf(k), "translate(22.5 38.3) rotate(-9) scale(.95)"),

    cinema: (k) =>
      r7(k.wall, 0, 0, 44, 40) +
      p5(k.wall2, "M4 0h40v25H0z") +
      p5(k.scr, "M7 2h37v17q-19-2.5-37 0z") +
      p5(k.scr2, "M7 2h20L14 18.3 7 19z") +
      p5(k.hill, "M7 19q5-6 11-3 6-5 13-1 7-4 13-1v5q-19-2.5-37 0z") +
      c8(k.planet, 36, 8.5, 4) +
      p5(k.ring, "M29.5 11.3q6.5 1.8 13-6-4.5 9.5-13 6z") +
      p5(k.seatlo, "M0 30V24q0-3 3-3h4q3 0 3 3 0-3 3-3h18q0 0 0 3 0-3 3-3h4q3 0 3 3 0-3 3-3v9z") +
      p5(
        k.seat,
        "M27 40v-9q0-4.5 4.5-4.5h11q4.5 0 4.5 4.5v9zM-4 40v-9q0-4.5 4-4.5h1q5 0 5 4.5v9z",
      ) +
      p5(k.seathi, "M27 32v-1q0-4.5 4.5-4.5H44v1.8H32q-4 0-5 3.7z") +
      g5(
        "popcorn",
        dots5(k.pop, 3.4, [
          [9.5, 15],
          [15, 11.5],
          [20.5, 13],
          [24, 16],
          [16, 16],
        ]) +
          dots5(k.pophi, 2.1, [
            [9, 14],
            [14.5, 9.8],
            [20.5, 11.5],
            [17, 15],
            [24, 15],
          ]) +
          dots5(k.poplo, 1, [
            [12, 14.5],
            [18, 12.5],
            [21.5, 15.5],
          ]) +
          p5(k.w, "M5.5 17h22l-2.5 25H8z") +
          p5(k.a, "M5.5 17h4.4l1.3 25H8zM14.3 17h4.4l-.5 25h-3.4z") +
          p5(k.alo, "M23.1 17h4.4L25 42h-3.2z") +
          p5(k.wlo, "M18.7 17h4.4l-1.3 25h-3.6z") +
          r7(k.rim, 5, 16, 23, 2.2),
      ) +
      c8(k.pop, 36.5, 25.5, 2) +
      c8(k.pophi, 35.7, 25, 1.2),

    "slept-in": (k) =>
      r7(k.cur, 0, 0, 44, 25) +
      r7(k.floor, 0, 25, 5, 15) +
      p5(k.curlo, "M3 0h3.5l-1 25H2zM11 0h3v25h-4zM35 0h3l1.5 25H36zM42 0h2v25h-2z") +
      p5(k.beam, "M24 0h10l2 25H20z") +
      g5("gap", p5(k.gap, "M26 0h6q2 12 1 25h-9q3-12 2-25z")) +
      p5(k.wood, "M2 40V17q0-3.5 3.5-3.5H46V40z") +
      p5(k.woodhi, "M2 17q0-3.5 3.5-3.5H46V16H5.5Q3 16 2 18.5z") +
      p5(k.sheet, "M4 24h42v17H0z") +
      g5(
        "clock",
        p5(k.clock, "M-8.5-3.3a4.2 4.2 0 0 1 5.9-5.9zM8.5-3.3a4.2 4.2 0 0 0-5.9-5.9z") +
          c8(k.clock, 0, 0, 7.3) +
          c8(k.face, 0, 0, 5.3) +
          l5(k.ink, 1.7, "M0-3.8V.8M.8 0H-3.8"),
        at4(25, 20, 1, -12),
      ) +
      g5("pillow", p5(k.pil, PILLOW) + e5(k.hollow, 0, 0.3, 7.5, 3.5), at4(10, 22, 0.75, 4)) +
      g5(
        "pillow-2",
        p5(k.pil, PILLOW) + p5(k.pillo, "M-12 1q12 3.5 24-1v4q0 3-3 3-9-1.5-18 0-3 0-3-3z"),
        at4(39, 21.5, 0.75, -8),
      ) +
      g5(
        "blanket",
        r7(k.b, 0, 30, 44, 10) +
          p5(k.lit, "M25 31h9l-4 9H19z") +
          p5(k.blo, "M8.5 33q2 3.5 0 7H6q2-3.5 2.5-7zM38 33q0 3.5 3 7h-3q-2-3.5 0-7z") +
          p5(k.under, "M-1 27.7Q13 26 26 27T45 26.7V32Q22 29.5-1 32.5z"),
      ),

    book: (k) =>
      r7(k.wall, 0, 0, 44, 40) +
      p5(k.lit, "M0 4l12-4h12L0 16zM44 12v15L28 40H12z") +
      p5(k.leaf, "M36 27q6-1 7 4-6 1-7-4z") +
      p5(k.gap, "M7 0h1.3L4.5 40H3zM36 0h1.3L41 40h-1.5z") +
      g5(
        "book",
        p5(k.shade, "M2 35L6 9l36 1 3 26-3 2H5z") +
          p5(
            k.a,
            "M.5 32.5L5 7.5Q5.2 6 6.5 6h31Q38.8 6 39 7.5l4.5 25q.3 2.5-2.2 2.5H2.7Q.2 35 .5 32.5z",
          ) +
          p5(
            k.pagelo,
            "M2.5 31.5L7 7q8.5-3 15 1 6.5-4 15-1l4.5 24.5Q31.5 28.5 22 33q-9.5-4.5-19.5-1.5z",
          ) +
          p5(
            k.page,
            "M4 29L8 6.7Q16 4 22 7.7v23Q13 26 4 29zM40 29L36 6.7Q28 4 22 7.7v23q9-4.7 18-1.7z",
          ) +
          p5(
            k.pageshade,
            "M22 8h14.5l2.7 16Q29.5 23 22 30.5zM22 7.7q-1.8-1.2-4-1.7l1 22.7q1.7.8 3 2z",
          ) +
          l5(
            k.line,
            1.5,
            "M9.8 11.5q3.5-1.5 6.7-.4M9.2 15.5q3.8-1.5 7.3-.4M8.6 19.5q3.8-1.5 7.5-.4",
          ) +
          g5(
            "leaf",
            p5(k.page, "M22 7.7Q24.5 0 34.5 0L38 19q-10 1-16 11.7z") +
              p5(k.pageshade, "M34.5 0q3.5-.3 4.5 2l2.5 14.5q-.5 2.3-3.5 2.5z") +
              l5(k.line, 1.5, "M26.5 8q3.5-3 7-3.3M27 12q3.5-3 7.3-3.3"),
          ),
        "rotate(-4 22 20)",
      ) +
      g5(
        "glasses",
        c8(k.lens, 9, 31.5, 3.5) +
          c8(k.lens, 18.2, 30.5, 3.5) +
          l5(
            k.rim,
            1.5,
            "M5.5 31.5a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0M14.7 30.5a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0M12.3 30.5q1.2-1 2.5-.300",
          ),
      ),

    games: (k) =>
      r7(k.wall, 0, 0, 44, 40) +
      r7(k.cab, 0, 9.5, 44, 5) +
      r7(k.mat, 0, 14, 44, 26) +
      r7(k.mat2, 0, 17, 44, 2.5) +
      r7(k.mat2, 0, 27, 44, 3) +
      l5(k.mat3, 1, "M0 22h44M0 35h44") +
      g5(
        "screen",
        r7(k.tv, 2, -1, 29, 11.5) +
          r7(k.scr, 4, -1, 25, 9.5) +
          p5(k.s1, "M4 6h9v2.5H4zM17 6h12v2.5H17z") +
          p5(k.s2, "M7 2.5h3.5V6H7z") +
          p5(k.s3, "M13 1h2.5v2.5h-2.5zM17.5 1H20v2.5h-2.5zM24 2.5h2.5V5H24z"),
      ) +
      e5(k.shade, 36, 26.5, 6, 1.8) +
      g5("tea", iced(k), at4(37.3, 26.5, 0.74)) +
      e5(k.shade, 18, 36, 13.5, 3) +
      g5("controller", padSmall(k), at4(16.5, 28, 0.7, -12)),

    music: (k) =>
      r7(k.wall, 0, 0, 44, 40) +
      p5(
        k.lit,
        "M1 2l15-2v13L1 16zM19 0h16v10l-16 3zM1 19l15-3v15L1 33zM19 15.5l16-3V28l-16 2.5z",
      ) +
      r7(k.floor, 0, 33, 44, 7) +
      g5(
        "headphones",
        p5(k.hlo, "M30.5 30q-1.5-13 6.5-13t6.5 13h-2.2q.7-10.5-4.3-10.5T32.7 30z") +
          e5(k.h, 31.7, 31.5, 2.8, 4.6) +
          e5(k.h, 42.3, 31.5, 2.8, 4.6) +
          e5(k.pad, 33.6, 31.5, 1.7, 3.8) +
          e5(k.pad, 40.4, 31.5, 1.7, 3.8),
      ) +
      g5(
        "guitar",
        p5(k.shade, "M4-26q9 0 15 9l7 24q0 18-20 20L-10 8z") +
          r7(k.neck, -3.5, -66, 7, 50) +
          p5(k.sidelo, "M-1-29q14-3 18 7 1 7-2 12 9 7 8 17Q21 26 3 26q-20 0-23-18l8-16z") +
          p5(k.top, BODY) +
          p5(k.tophi, "M-4-30q-11-2-12 7-.5 7 3 12-9 6-9 16l2 7Q-19-4-9-10q-5-9-3-15 2-4 8-5z") +
          c8(k.hole, 0, -9, 6.5) +
          r7(k.neck, -3.5, -36, 7, 21) +
          r7(k.bridge, -9, 7, 18, 4) +
          l5(k.string, 1.8, "M0-66V8"),
        at4(14, 25, 0.62, 24),
      ),

    visit: (k) =>
      r7(k.wall, 0, 0, 44, 40) +
      r7(k.floor, 0, 24, 44, 16) +
      r7(k.frame, 12, -1, 20, 25) +
      r7(k.in, 14, -1, 16, 25) +
      r7(k.in2, 14, -1, 9, 25) +
      p5(k.lampc, "M16 7.5q0-4.5 4-4.5t4 4.5z") +
      p5(k.plant, "M27 17q-4-3-3-7.5 4 2 3 7.5zM27 17q0-5 2.5-7 1.5 4-2.5 7z") +
      r7(k.potc, 25, 17, 4, 4) +
      g5(
        "door",
        p5(k.door, "M32-1l8 2.5V28l-8-4z") +
          p5(k.doorlo, "M33.5 2.5l5 1.5v8l-5-1zM33.5 14l5 1.5v9l-5-2.5z"),
      ) +
      p5(k.floorlit2, "M13 24h18l11 16H3z") +
      p5(k.floorlit, "M15 24h14l8 16H7z") +
      pair(shoe2(k.s2, k.s2in), at4(18.5, 27.5, 0.6)) +
      pair(shoe2(k.s4, k.s4in), at4(28, 27, 0.5, 8)) +
      pair(shoe2(k.s1, k.s1in), at4(26, 35, 0.75, -4)) +
      pair(shoe2(k.s3, "", l5(k.s3lo, 2, "M-2.8-2h5.6M-3 2h6")), at4(15.5, 35, 0.72, 7)) +
      pair(shoe2(k.s5, k.s2), at4(36.5, 34, 0.66, -10)) +
      g5(
        "slippers",
        g5("left", slip(k), at4(3.8, 28.5, 0.74, 14)) +
          g5("right", slip(k), at4(7.5, 32.5, 0.74, -28)),
      ),

    birthday: (k) =>
      r7(k.wall, 0, 0, 44, 40) +
      p5(k.glow, "M13 0h20l9 31H2z") +
      p5(k.glow2, "M18 0h10l6 31H10z") +
      r7(k.cloth, 0, 31, 44, 9) +
      g5("twig", twig(k), "translate(6 1) scale(.62)") +
      `<g transform="scale(.64)">${g5("balloons", l5(k.str, 1.7, "M60 24q-3 8 0 14") + balloon(k.b1, k.b1hi, 60, 3))}</g>` +
      p5(k.leaf, "M-2 36Q8 30 24 31.5 38 30 46 34V40H-2z") +
      g5("cake", jelly(k), "translate(21 23) scale(.66)") +
      `<g transform="translate(-2.8 -2) scale(.66)">${
        candles(k, 3.6, [
          [23, 35.5, k.c1],
          [36, 34, k.c4],
          [49, 35.5, k.c3],
        ]) +
        bloom(k, [
          [28.5, 40, k.f2],
          [43, 40, k.f1],
        ])
      }</g>`,

    "power-cut": (k) =>
      r7(k.wall, 0, 0, 44, 40) +
      c8(k.glow, 29, 14, 21) +
      c8(k.glow2, 30.5, 13.5, 13) +
      c8(k.glow3, 31, 13, 7.5) +
      g5(
        "lamp",
        c8(k.bulb, 20, 6.3, 2.3) + p5(k.cap, "M19.4-1h1.3v3q4 .5 4.3 4.5H15Q15.3 2.5 19.4 2z"),
      ) +
      g5(
        "fan",
        r7(k.fanlo, 7, 18, 2, 20) +
          c8(k.fan, 7.5, 12, 8) +
          c8(k.wall, 7.5, 12, 6.5) +
          p5(
            k.blade,
            "M7.5 12q-6-1-4.5-5Q7 5.5 7.5 12zM7.5 12q4-4.5 6.5-1.5Q14 14.5 7.5 12zM7.5 12q2 6-2 6.5Q2.5 16 7.5 12z",
          ) +
          l5(k.fanhi, 1.4, "M10 4.5q5 2 5 7.5t-5 7.5") +
          c8(k.hub, 7.5, 12, 1.9),
      ) +
      e5(k.edge, 23, 36.5, 26, 9.5) +
      e5(k.table, 23, 34.7, 26, 9.5) +
      e5(k.tablehi, 28, 32.5, 15, 5.5) +
      g5(
        "board",
        p5(k.edge, "M4 27.5l15-.7 5.5 11.5L-1 40z") +
          p5(k.sq, "M4 28.5l14.5-.7 4.5 9.7-22.5 1.3z") +
          p5(
            k.sq2,
            "M3.1 31l5.6-.3-.3 3.2-6.4.4zM8.9 28.3l4.8-.3.5 2.4-5.5.3zM8.4 33.9l6.4-.3.8 4.3-7.5.5zM14.2 30.4l5.4-.2 1.4 3.1-6.2.3z",
          ),
      ) +
      cap(k, 11.3, 28.8, 2.5, 1) +
      cap(k, 17.6, 31.3, 2.7, 1) +
      cap(k, 5.5, 32, 2.8) +
      cap(k, 12, 35.5, 3.2) +
      g5(
        "candle",
        e5(k.shade, 34, 34.5, 8, 2.6) +
          e5(k.dishlo, 32, 33, 7, 2.6) +
          e5(k.dish, 32, 32, 7, 2.6) +
          p5(k.wax, "M28.8 19q3.2-1.2 6.4 0v12.5q-3.2 1.5-6.4 0z") +
          p5(k.waxlo, "M33.5 18.7l1.7.3v12.5l-2.5 1q1-7 .8-13.8z") +
          g5(
            "flame",
            p5(k.flame, "M32 5.5q4.5 6 3.6 9.3-.9 2.9-3.6 2.9t-3.6-2.9Q27.5 11.5 32 5.5z") +
              p5(k.flamehi, "M32 10.5q2.2 3 1.7 4.7-.5 1.5-1.7 1.5t-1.7-1.5Q29.8 13.5 32 10.5z"),
          ),
      ),

    "very-hot": (k) =>
      r7(k.sky, 0, 0, 44, 40) +
      c8(k.ring, 31, 10, 17) +
      c8(k.sun, 31, 10, 11.5) +
      (k.eve ? p5(k.ring, "M18 12.5h26v1.8H18z") + p5(k.sky, "M16 16.5h28v2.2H16z") : "") +
      g5(
        "wires",
        l5(k.pole, 1.2, "M26 0q7 5 13 5t6-3") + p5(k.pole, "M38 1h2.2v21.5H37.7zM35 4.3h8v1.7h-8z"),
      ) +
      r7(k.side, 0, 22, 44, 18) +
      p5(k.road, "M27 22h6l12 18H1z") +
      p5(k.roadlo, "M30.5 22H33l12 18H34z") +
      p5(k.ring, "M25.5 23.5q4.5-.8 8.5 0l1 1.6q-5-.8-11.3 0z") +
      p5(k.line, "M28.5 28H31l-1 4h-3zM25.5 35h4L28.5 41h-5z") +
      g5(
        "lolly",
        p5(k.stick, "M-3 18h6v30h-6z") +
          p5(k.ice, LOLLY) +
          p5(k.icelo, "M5-10q5 0 6 2.5V17q0 3-2 3v7q0 3-2 3-2.5 0-2.5-4 1.5-16 .5-36z") +
          p5(k.icehi, "M-11-8q0-12 11-12-7 3-7 13v25q-4 0-4-3z") +
          p5(k.frost, "M6-18q-2 4 1 5.5 3 1 4 4.5-7 0-8-4-.5-4 3-6z"),
        at4(16.5, 15, 0.68, 9),
      ) +
      g5(
        "drops",
        p5(k.drop, "M20.5 33.5q2.3 3.2 0 4.7-2.3-1.5 0-4.7zM10 30.5q2 2.8 0 4.2-2-1.4 0-4.2z"),
      ),
  };

  const KEY = {
    meeting: "meeting",
    "video-call": "call",
    paperwork: "paper",
    cinema: "cinema",
    "slept-in": "sleep",
    book: "book",
    games: "games",
    music: "music",
    visit: "visit",
    birthday: "bday",
    "power-cut": "cut",
    "very-hot": "hot",
  };
  PARTS[PARTS.length] = {
    names: Object.keys(big),
    draw: ({ name, theme, width }) =>
      width < 60
        ? `<svg viewBox="0 0 44 40">${small[name](P[theme][KEY[name]])}</svg>`
        : `<svg viewBox="0 0 72 64">${big[name](P[theme][KEY[name]])}</svg>`,
  };
})();
const BY = Object.fromEntries(PARTS.flatMap((a) => a.names.map((n) => [n, a])));
export default {
  names: [
    "park",
    "birthday",
    "taxi",
    "parcel",
    "island-boat",
    "power-cut",
    "laundry",
    "airport",
    "video-call",
    "nothing-special",
    "work-desk",
    "market",
    "pool",
    "paperwork",
    "cinema",
    "iced-coffee",
    "muay-thai",
    "waterfall",
    "games",
    "work-cafe",
    "ill-home",
    "shopping-centre",
    "gym",
    "motorbike-ride",
    "traffic-jam",
    "massage",
    "mountains",
    "cooked-home",
    "haircut",
    "dinner-friends",
    "heavy-rain",
    "long-walk",
    "bus",
    "slept-in",
    "very-hot",
    "convenience-store",
    "music",
    "stayed-home",
    "street-food",
    "book",
    "visit",
    "meeting",
    "sea",
    "skytrain",
    "next-before-lunch",
    "next-at-the-table",
    "next-stall",
    "next-ride",
    "next-home",
    "next-nobody",
  ],
  draw: (o) => BY[o.name].draw(o),
};
