# Multilingual CS MCP App

MCP Apps (SEP-1865) を活用した、多言語カスタマーサポート AI ダッシュボード。

AIチャット画面内にインタラクティブな UI を埋め込み、多言語チケットの翻訳・トリアージ・返信生成から、Vonage CPaaS による SMS / WhatsApp / 音声通話までを一気通貫で操作できる MCP Server です。

## 機能一覧

| ツール | 説明 | UI |
|---|---|---|
| `triage_dashboard` | 全チケットを緊急度スコアで自動分類 | トリアージダッシュボード |
| `view_ticket` | チケット詳細 + リアルタイム翻訳 (OpenAI) | チケットビュー |
| `draft_reply` | 顧客の言語で返信ドラフト自動生成 + バックトランスレーション | 返信ドラフト |
| `send_customer_notify` | Vonage SMS / WhatsApp で顧客に通知送信 | 顧客通知パネル |
| `escalate_call` | Vonage Voice API でマネージャーに自動架電 (TTS) | なし (テキスト応答のみ) |
| `analytics_overview` | 言語別・チャネル別・優先度別の統計 | 分析ダッシュボード |

## アーキテクチャ

```
MCP Host (Claude Desktop / basic-host)
  └── Sandboxed iframe (MCP App View)
        ↕ postMessage (JSON-RPC)
MCP Server (Node.js)
  ├── 6 Tools + 4 UI Resources
  ├── OpenAI gpt-4o-mini ── リアルタイム翻訳・返信生成
  ├── Vonage CPaaS ──────── SMS / WhatsApp / Voice
  └── Mock Layer ─────────── チケット / CRM / Slack
```

## 前提条件

- Node.js 18+
- OpenAI API Key (翻訳・返信生成に使用)
- Vonage アカウント (SMS / Voice を実際に試す場合。なくてもモックモードで動作)

## セットアップ

### 1. インストール

```bash
git clone https://github.com/fm-yodai/multilingual-cs-mcp-app.git
cd multilingual-cs-mcp-app
npm install
```

### 2. 環境変数の設定

```bash
cp .env.example .env
```

`.env` を編集:

```bash
# Vonage credentials (任意: 実SMS/Voice を使う場合)
VONAGE_API_KEY=your_api_key
VONAGE_API_SECRET=your_api_secret
VONAGE_APPLICATION_ID=your_app_id
VONAGE_PRIVATE_KEY_PATH=./private.key
VONAGE_SMS_FROM=your_vonage_number
VONAGE_WHATSAPP_FROM=your_whatsapp_number
TEST_TO_NUMBER=your_test_phone_number

# OpenAI (必須: 翻訳・返信生成に使用)
OPENAI_API_KEY=your_openai_api_key

# Vonage をモックにする場合 (API Key 不要)
VONAGE_MOCK=true

# Server
PORT=3001
```

> **`TEST_TO_NUMBER`**: 設定すると SMS / WhatsApp / Voice すべての送信先がこの番号に上書きされます。エスカレーション (`escalate_call`) でも `managerPhone` 未指定時のフォールバック先として使用されます。

### 3. ビルド

```bash
npm run build
```

### 4. 起動

**開発モード** (View のホットリロード + サーバー自動再起動):

```bash
npm start
```

**stdio モード** (Claude Desktop / VS Code 向け):

```bash
npm run start:stdio
```

**HTTP モード** (basic-host / ブラウザテスト向け):

```bash
npx tsx main.ts
# → http://localhost:3001/mcp
```

## MCP Host への接続

### Claude Desktop

`claude_desktop_config.json` に追加:

```json
{
  "mcpServers": {
    "multilingual-cs": {
      "command": "npx",
      "args": ["tsx", "/path/to/multilingual-cs-mcp-app/main.ts", "--stdio"]
    }
  }
}
```

### basic-host (ブラウザテスト)

[ext-apps](https://github.com/modelcontextprotocol/ext-apps) の basic-host を使用:

```bash
git clone https://github.com/modelcontextprotocol/ext-apps.git
cd ext-apps
npm install
cd examples/basic-host
SERVERS='["http://localhost:3001/mcp"]' npx tsx serve.ts
# → http://localhost:8080
```

## Vonage セットアップ (任意)

Vonage API を実際に使う場合の手順です。`VONAGE_MOCK=true` ならこの手順は不要です。

1. [Vonage Dashboard](https://dashboard.nexmo.com) でアカウント作成
2. **Applications** → 新規アプリケーション作成
   - Messages capability を ON
   - Voice capability を ON
   - Generate public/private key → `private.key` をプロジェクトルートに配置
3. **Numbers** → 仮想番号を購入し、アプリケーションにリンク
4. WhatsApp は [Messages API Sandbox](https://dashboard.nexmo.com/messages/sandbox) でセットアップ
5. `.env` に認証情報を記入

## ディレクトリ構成

```
multilingual-cs-mcp-app/
├── main.ts                 # エントリポイント (stdio / HTTP 切替)
├── server.ts               # MCP Server (ツール・UIリソース登録)
├── src/
│   ├── tools/              # ツールハンドラ (1ファイル1ツール)
│   ├── services/           # 外部API連携 (OpenAI 翻訳)
│   ├── vonage/             # Vonage API ラッパー (SMS / WhatsApp / Voice)
│   ├── mocks/              # モックデータ (チケット / 顧客 / Slack)
│   └── types/              # 共有型定義
├── views/                  # MCP App View (HTML + TS per view)
│   ├── shared/             # 共通スタイル (styles.css) ・テーマ対応 (theme.ts)
│   ├── ticket-view.html/ts
│   ├── reply-draft.html/ts
│   ├── triage-dashboard.html/ts
│   ├── customer-notify.html/ts
│   └── analytics.html/ts
├── vite.config.ts          # Vite ビルド設定 (single-file HTML)
└── dist/views/             # ビルド済み単一HTML (Vite生成)
```

## 技術スタック

| カテゴリ | 技術 |
|---|---|
| Runtime | Node.js 18+, TypeScript (strict), ESM |
| MCP | `@modelcontextprotocol/sdk`, `@modelcontextprotocol/ext-apps` |
| 翻訳 / AI | OpenAI `gpt-4o-mini` |
| 通信 API | Vonage Messages API (SMS, WhatsApp), Vonage Voice API (TTS) |
| View バンドル | Vite + `vite-plugin-singlefile` |
| 開発ツール | `tsx`, `concurrently` |

