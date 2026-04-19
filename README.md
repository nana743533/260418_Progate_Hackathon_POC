# ニコニコ風コメントオーバーレイシステム

視聴者がスマホからコメントを送信し、メインモニターの映像上にニコニコ動画風にコメントが流れるリアルタイムオーバーレイシステム。

## アーキテクチャ

```
スマホ (/comment)
  │
  │ sendComment mutation
  ▼
AWS AppSync (GraphQL API)
  │
  │ onComment subscription (WebSocket)
  ▼
モニター (/monitor)
  ├── <video> IVS ライブ映像
  └── <canvas> コメントオーバーレイ（右→左スクロール）
```

**映像配信:**
```
カメラ → OBS → IVS Ingest (RTMPS) → IVS Playback → /monitor の <video>
```

## 技術スタック

| レイヤー | 技術 |
|---------|------|
| フロントエンド | Next.js 15 (App Router) / React 19 / Tailwind CSS |
| GraphQL クライアント | AWS Amplify JS SDK |
| バックエンド | AWS AppSync (NoneDataSource / Subscription) |
| 映像配信 | Amazon IVS |
| ホスティング | ECS Fargate + ALB |
| コンテナレジストリ | Amazon ECR |
| インフラ定義 | AWS CDK (TypeScript) |

## ディレクトリ構成

```
.
├── frontend/           Next.js アプリケーション
│   ├── src/app/
│   │   ├── page.tsx          トップページ（/comment, /monitor へのリンク）
│   │   ├── comment/page.tsx  コメント送信ページ（スマホ向け）
│   │   └── monitor/page.tsx  モニター表示ページ（映像 + コメント描画）
│   ├── src/lib/
│   │   ├── amplify-config.ts AppSync 接続設定
│   │   └── graphql.ts        GraphQL クエリ定義
│   ├── Dockerfile            Fargate 用 Docker イメージ
│   └── .env.example          環境変数テンプレート
├── infra/              AWS CDK インフラ定義
│   ├── bin/app.ts            CDK エントリーポイント
│   ├── lib/comment-overlay-stack.ts  スタック定義（AppSync / IVS / ECS Fargate）
│   └── graphql/schema.graphql        GraphQL スキーマ
└── package.json        npm workspaces ルート
```

## セットアップ

### 前提条件

- Node.js 20+
- Docker（OrbStack 推奨）
- AWS CLI（認証情報設定済み）
- AWS CDK（`npm install` で入る）

### 1. 依存パッケージのインストール

```bash
npm install
```

### 2. CDK Bootstrap（初回のみ）

```bash
cd infra
npx cdk bootstrap aws://ACCOUNT_ID/ap-northeast-1
```

### 3. インフラのデプロイ

```bash
cd infra
npx cdk deploy
```

デプロイ完了後、以下の Outputs が表示される:

| Output | 用途 |
|--------|------|
| `GraphQLEndpoint` | AppSync エンドポイント URL |
| `GraphQLApiKey` | AppSync API キー |
| `IvsIngestEndpoint` | OBS に設定する配信先 URL |
| `IvsPlaybackUrl` | ブラウザで再生する映像 URL |
| `FrontendUrl` | デプロイされたフロントエンドの URL |

### 4. 環境変数の設定（ローカル開発用）

```bash
cd frontend
cp .env.example .env.local
```

`.env.local` に CDK Outputs の値を設定:

```env
NEXT_PUBLIC_APPSYNC_ENDPOINT=https://xxxxx.appsync-api.ap-northeast-1.amazonaws.com/graphql
NEXT_PUBLIC_APPSYNC_API_KEY=da2-xxxxx
NEXT_PUBLIC_AWS_REGION=ap-northeast-1
NEXT_PUBLIC_IVS_PLAYBACK_URL=https://xxxxx.playback.live-video.net/...m3u8
```

### 5. ローカル開発サーバーの起動

```bash
cd frontend
npm run dev
```

http://localhost:3000 でアクセス。

## デプロイ（フロントエンド更新）

コードを変更した後の再デプロイ手順:

```bash
# 1. Docker イメージのビルド
cd frontend
docker build --platform linux/amd64 \
  --build-arg NEXT_PUBLIC_APPSYNC_ENDPOINT="..." \
  --build-arg NEXT_PUBLIC_APPSYNC_API_KEY="..." \
  --build-arg NEXT_PUBLIC_AWS_REGION="ap-northeast-1" \
  --build-arg NEXT_PUBLIC_IVS_PLAYBACK_URL="..." \
  -t comment-overlay-frontend .

# 2. ECR にログイン & push
aws ecr get-login-password --region ap-northeast-1 | \
  docker login --username AWS --password-stdin ACCOUNT_ID.dkr.ecr.ap-northeast-1.amazonaws.com

docker tag comment-overlay-frontend:latest \
  ACCOUNT_ID.dkr.ecr.ap-northeast-1.amazonaws.com/comment-overlay-frontend:latest
docker push \
  ACCOUNT_ID.dkr.ecr.ap-northeast-1.amazonaws.com/comment-overlay-frontend:latest

# 3. Fargate のタスクを再起動（新イメージで起動）
aws ecs update-service --cluster FrontendCluster \
  --service $(aws ecs list-services --cluster FrontendCluster --query 'serviceArns[0]' --output text) \
  --force-new-deployment
```

## OBS 配信設定

1. OBS の「設定」→「配信」を開く
2. サービス: 「カスタム」
3. サーバー: CDK Output の `IvsIngestEndpoint`（`rtmps://...`）
4. ストリームキー: AWS コンソールから IVS の Stream Key を確認

## 設計上のポイント

- **ステートレス**: コメントは DB に保存せず、AppSync NoneDataSource + Subscription でリアルタイムブロードキャストのみ
- **Canvas 描画**: CSS animation ではなく `requestAnimationFrame` で毎フレーム描画し、大量コメントでもパフォーマンスを維持
- **15 レーン制**: 画面縦方向を 15 分割し、ランダムにレーン割り当てすることでコメントの重なりを軽減
- **IVS 未設定でも動作**: 映像なしでコメントオーバーレイ単体のデモが可能
