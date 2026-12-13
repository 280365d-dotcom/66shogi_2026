// =========================
// nnue フォルダにある評価関数（.nnue ファイル）を調べて、一覧にする
//   使いたい .nnue ファイルを nnue フォルダに入れておくと、画面で選べるようになる
// =========================
const fs = require("fs");
const path = require("path");

const NNUE_DIR = path.join(__dirname, "nnue");   // .nnue ファイルを入れるフォルダ

// 画面のメニューで使う、特別な選択肢
const KEEP = "";                     // エンジンの設定のまま（何も送らない）
const CLASSICAL = "__classical__";   // NNUE を使わない（クラシカル評価）

// nnue フォルダの .nnue ファイルを一覧にする（新しいものが上）
// 返すもの: [{ file: "66shogiv3.nnue", size: 34356640, mtimeMs: ... }, ...]
function listNnues() {
    if (!fs.existsSync(NNUE_DIR)) return [];

    return fs.readdirSync(NNUE_DIR)
        .filter(file => file.toLowerCase().endsWith(".nnue"))
        .map(file => {
            const stat = fs.statSync(path.join(NNUE_DIR, file));
            return { file, size: stat.size, mtimeMs: stat.mtimeMs };
        })
        .filter(info => info.size > 0)
        .sort((a, b) => b.mtimeMs - a.mtimeMs);
}

// "66shogiv3.nnue" → エンジンに渡す .nnue ファイルの場所（nnue フォルダの外は使わせない）
//   エンジンは GUI のフォルダで起動するので、"nnue/66shogiv3.nnue" のように GUI のフォルダからの場所で渡す
//   （フォルダの場所に日本語が入っていても、Windows の fairy-stockfish が読めるように）
function nnuePath(file) {
    return "nnue/" + path.basename(String(file));
}

// 画面で選んだ評価関数を、エンジンのオプションに足す
//   engineInfo: エンジンの情報（usi で返ってきたオプションの一覧を持っている）
//   choice: KEEP / CLASSICAL / .nnue のファイル名
//   返すもの: { options: 足したあとのオプション, label: 名前につける説明（なければ ""） }
function applyNnue(engineInfo, choice, options) {

    const result = { ...options };
    const names = engineInfo.options.map(o => o.name);

    // USI では「Use NNUE」が「Use_NNUE」になるので、どちらの書き方でも見つける
    const evalFile = names.find(n => n === "EvalFile");
    const useNnue = names.find(n => n === "Use_NNUE" || n === "Use NNUE");

    if (!choice) return { options: result, label: "" };   // エンジンの設定のまま

    if (choice === CLASSICAL) {
        if (useNnue) result[useNnue] = "false";
        return { options: result, label: "クラシカル" };
    }

    // .nnue を使う（nnue フォルダにあるものだけ）
    const exists = listNnues().some(n => n.file === choice);
    if (!exists || !evalFile) return { options: result, label: "" };

    result[evalFile] = nnuePath(choice);
    if (useNnue) result[useNnue] = "true";
    return { options: result, label: choice };
}

module.exports = { listNnues, nnuePath, applyNnue, KEEP, CLASSICAL };
