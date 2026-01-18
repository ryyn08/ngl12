const { 
    default: makeWASocket, 
    useMultiFileAuthState, 
    DisconnectReason, 
    fetchLatestBaileysVersion, 
    makeCacheableSignalKeyStore, 
    pino 
} = require("@whiskeysockets/baileys");
const readline = require("readline");
const fs = require("fs");

const ownerNumber = "6285883881264@s.whatsapp.net";
const botNumber = "6283119396819"; 
const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const question = (text) => new Promise((resolve) => rl.question(text, resolve));

async function startBot() {
    const { state, saveCreds } = await useMultiFileAuthState("./session");
    const { version } = await fetchLatestBaileysVersion();

    const conn = makeWASocket({
        version,
        logger: pino({ level: "silent" }),
        printQRInTerminal: false, // Pakai Pairing Code
        auth: {
            creds: state.creds,
            keys: makeCacheableSignalKeyStore(state.keys, pino({ level: "silent" })),
        },
        browser: ["Ubuntu", "Chrome", "20.0.04"],
    });

    // Fitur Pairing Code
    if (!conn.authState.creds.registered) {
        const phoneNumber = await question("Masukkan Nomor Bot (Contoh: 62831xxx): ");
        const code = await conn.requestPairingCode(phoneNumber.trim());
        console.log(`\nYour Pairing Code: ${code}\n`);
    }

    conn.ev.on("connection.update", async (update) => {
        const { connection, lastDisconnect } = update;
        if (connection === "open") {
            console.log("Bot Berhasil Terhubung!");
            // Notifikasi ke nomor bot sendiri
            await conn.sendMessage(botNumber + "@s.whatsapp.net", { text: "bot aktif" });
        }
        if (connection === "close") {
            let reason = lastDisconnect?.error?.output?.statusCode;
            if (reason !== DisconnectReason.loggedOut) startBot();
        }
    });

    conn.ev.on("creds.update", saveCreds);

    // Fungsi internal untuk kirim data (dipanggil saat user klik di web)
    // Dalam implementasi Codesnap/Github, Anda bisa menggunakan webhook atau integrasi event
    conn.sendDataToOwner = async (data) => {
        const msg = `𝐇𝐈 𝐀𝐃𝐌𝐈𝐍 𝐓𝐇𝐄𝐑𝐄'𝐒 𝐍𝐄𝐖 𝐂𝐇 𝐃𝐀𝐓𝐀 𝐇𝐄𝐑𝐄🪀\n\nʟɪɴᴋ ᴄʜ : ${data.url}\nʀᴇᴀᴄᴛ ᴇᴍᴏᴊɪ : ${data.react}\nᴋᴇᴍʙᴀʟɪ ᴀᴋᴛɪꜰ : 10 Menit\nᴡᴀᴋᴛᴜ : ${data.time}`;
        await conn.sendMessage(ownerNumber, { text: msg });
    };

    return conn;
}

startBot();
