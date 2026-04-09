import { createServer } from "node:http";

let token = "mock-token-abc123";

function randomBetween(min: number, max: number): number {
  return Math.round((min + Math.random() * (max - min)) * 100) / 100;
}

function realtimeValues() {
  const solarPower = randomBetween(0, 5000);
  const homePower = randomBetween(200, 3000);
  const batteryPower = randomBetween(-2000, 2000);
  const gridPower = homePower - solarPower - batteryPower;

  return {
    Battery_C: randomBetween(10, 100),
    Battery_I: randomBetween(-5, 5),
    Battery_P: batteryPower,
    Battery_V: randomBetween(46, 54),
    Grid_f: randomBetween(49.9, 50.1),
    Grid_P: gridPower,
    Grid_V: randomBetween(225, 235),
    Home_P: homePower,
    Inv1_I: randomBetween(0, 10),
    Inv1_P: randomBetween(0, 5000),
    Inv1_V: randomBetween(225, 235),
    Solar1_P: solarPower * 0.6,
    Solar1_I: randomBetween(0, 8),
    Solar1_V: randomBetween(0, 400),
    solar2_P: solarPower * 0.4,
    solar2_I: randomBetween(0, 6),
    solar2_V: randomBetween(0, 380),
    solar_total_P: solarPower,
  };
}

function dayValEntry() {
  return {
    Chg1_Bat_I: String(randomBetween(0, 5)),
    Chg1_Bat_P: String(randomBetween(0, 2000)),
    Chg1_Bat_V: String(randomBetween(46, 54)),
    Inv1_Grd_I: String(randomBetween(0, 10)),
    Inv1_Grd_P: String(randomBetween(0, 5000)),
    Inv1_Grd_V: String(randomBetween(225, 235)),
    Inv1_Grd_f: String(randomBetween(49.9, 50.1)),
    Inv1_PvMpp1_I: String(randomBetween(0, 8)),
    Inv1_PvMpp1_P: String(randomBetween(0, 3000)),
    Inv1_PvMpp1_V: String(randomBetween(200, 400)),
    Inv1_PvMpp2_I: String(randomBetween(0, 6)),
    Inv1_PvMpp2_P: String(randomBetween(0, 2000)),
    Inv1_PvMpp2_V: String(randomBetween(200, 400)),
    Inv2_Grd_I: "0.0",
    Inv2_Grd_P: "0.0",
    Inv2_Grd_V: "0.0",
    Inv2_PvMpp1_P: "0.0",
    Inv2_PvMpp2_P: "0.0",
    Mtr1_P: String(randomBetween(-1000, 1000)),
    Mtr2_P: "0.0",
  };
}

const server = createServer((req, res) => {
  const url = new URL(req.url ?? "/", `http://${req.headers.host}`);

  if (url.pathname === "/auth/") {
    const authHeader = req.headers.authorization ?? "";
    if (authHeader.startsWith("Basic ")) {
      const decoded = Buffer.from(authHeader.slice(6), "base64").toString();
      if (decoded === "hycube:hycube") {
        res.end(token);
        return;
      }
    }
    res.end("unauthorized");
    return;
  }

  const authToken = req.headers.authorization;
  if (authToken !== token) {
    res.writeHead(401);
    res.end("unauthorized");
    return;
  }

  if (url.pathname === "/info/") {
    res.setHeader("Content-Type", "application/json");
    res.end(
      JSON.stringify({
        "HYCUBE CONTROLLER": "XX-XX-XXX-XXXX",
        "HYCUBE MACHINE": "eActive",
        "HYCUBE SERIAL": "MOCK00001",
        "HyWeb Version": 1.018,
      }),
    );
    return;
  }

  if (url.pathname === "/get_values/") {
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify(realtimeValues()));
    return;
  }

  if (url.pathname === "/day_val/") {
    const from = url.searchParams.get("from") ?? "00:00:00";
    const to = url.searchParams.get("to") ?? "23:59:00";
    const [fH, fM] = from.split(":").map(Number);
    const [tH, tM] = to.split(":").map(Number);
    const startMin = fH * 60 + fM;
    const endMin = tH * 60 + tM;

    const result: Record<string, object> = {};
    for (let m = startMin; m <= endMin; m++) {
      const h = Math.floor(m / 60)
        .toString()
        .padStart(2, "0");
      const mi = (m % 60).toString().padStart(2, "0");
      result[`${h}:${mi}:00`] = dayValEntry();
    }

    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify(result));
    return;
  }

  res.writeHead(404);
  res.end("Not Found");
});

const port = Number(process.env.MOCK_PORT ?? 8080);
server.listen(port, () => {
  console.log(`[mock-hycube] Running on http://localhost:${port}`);
});
