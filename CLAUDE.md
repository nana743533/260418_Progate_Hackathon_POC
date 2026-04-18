# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

ニコニコ風コメントオーバーレイシステム。視聴者がスマホからコメントを送信し、メインモニターの映像上にニコニコ動画風にコメントが流れる。

## Architecture

モノレポ構成（npm workspaces）:

- `frontend/` — Next.js (App Router) + Tailwind CSS + AWS Amplify client
  - `/comment` — コメント送信ページ（スマホ向け、QRコードでアクセス）
  - `/monitor` — メインモニター表示ページ（IVS映像 + Canvas コメントオーバーレイ）
- `infra/` — AWS CDK (TypeScript)
  - AppSync GraphQL API（API Key認証、NoneDataSource → Subscriptionでリアルタイム配信）
  - Amazon IVS チャンネル（OBSから配信、ブラウザで再生）

**データフロー:**
- コメント: スマホ → AppSync Mutation → Subscription → モニターのCanvas描画
- 映像: カメラ → OBS → IVS Ingest → IVS Playback → モニターの`<video>`タグ

## Commands

```bash
# Install all dependencies (from repo root)
npm install

# Frontend dev server
cd frontend && npm run dev

# CDK deploy
cd infra && npx cdk deploy

# CDK diff (preview changes)
cd infra && npx cdk diff

# Frontend lint
cd frontend && npm run lint
```

## Environment Variables

`frontend/.env.local` に設定（`frontend/.env.example` を参照）:
- `NEXT_PUBLIC_APPSYNC_ENDPOINT` — AppSync GraphQL エンドポイント
- `NEXT_PUBLIC_APPSYNC_API_KEY` — AppSync API キー
- `NEXT_PUBLIC_AWS_REGION` — AWSリージョン（デフォルト: ap-northeast-1）
- `NEXT_PUBLIC_IVS_PLAYBACK_URL` — IVS再生URL（未設定時は映像なしでコメントのみ表示）

## Key Design Decisions

- AppSyncのNoneDataSourceを使用: コメントはDBに保存せず、Subscription経由でリアルタイム配信のみ（POCのためステートレス）
- コメント描画はCanvas API: CSS animationではなく、requestAnimationFrameで毎フレーム描画。大量コメントのパフォーマンスに有利
- IVS再生URLが未設定でも動作: コメントオーバーレイ単体でデモ可能
