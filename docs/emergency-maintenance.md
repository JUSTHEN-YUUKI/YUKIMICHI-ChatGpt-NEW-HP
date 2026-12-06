# YUKIMICHI 通常運営・メンテナンス運用

## 現在の方針（2026-12-06）

管理者が過去の緊急セキュリティメンテナンスの正式解除と本番公開を承認した。過去の解除禁止・永続停止指示は終了済み。通常公開を標準とし、過去の停止指示を改修や再デプロイの際に再適用しない。ルートの AGENTS.md が現行方針。

## 判定と設定

| 設定 | 動作 |
| --- | --- |
| MAINTENANCE_MODE=on（大文字小文字・前後空白を正規化） | 管理者が明示した新しい全体停止。ページは静的メンテナンスHTML、APIはJSONの503。既存Yahooアプリ表示互換を維持。 |
| MAINTENANCE_MODE=off / false / 0 / 未設定 / その他 | 通常公開。Production・Preview・Development・Vercel外で共通。 |
| PRODUCTION_MAINTENANCE_LOCK | 廃止。コードの固定ロックも環境変数によるロックも使用しない。 |
| MAINTENANCE_PREVIEW_SITE_ENABLED | 廃止。Previewのアクセス制御はVercel Deployment Protectionで行う。 |
| INQUIRY_MODE=off / false / 0 | 管理者による問い合わせ受付だけの停止。公開ページは停止しない。 |
| INQUIRY_MODE=on / 未設定 | 受付可能。ただし修正済みNode、SMTP設定、入力検証、Origin検査、honeypot、レート制限等の既存保護は必須。 |

環境変数変更は既存デプロイには反映されない。変更後は新しいデプロイで確認する。通常運営は全環境で MAINTENANCE_MODE=off、INQUIRY_MODE=on を推奨。停止用固定フラグ・Preview公開フラグを再追加しない。クエリ・ヘッダー・Cookie・時刻による切替は認めない。

## 安全なリリース

1. Git状態と最新フォーム改修を確認し、専用ブランチで最小修正する。
2. 対象GitHubリポジトリ・Vercelチーム・プロジェクト・本番ドメインの一致を確認する。過去のリンクやプロジェクト名だけで判断しない。
3. Production / Preview / Developmentの関連変数だけを正常化する。SMTP、DB、APIキー、認証、CAPTCHA等は保持し、秘密値を出力しない。
4. テスト・型検査・lint・ビルド・依存監査を実施し、保護されたPreviewで確認する。
5. 対象コミットを本番へ反映し、実際の本番URLでHTTP・画面・APIを確認する。古い脆弱なビルドへ戻して公開しない。
6. 問い合わせDB保存、管理者通知、顧客自動返信は独立して確認する。テストメールは管理者のメールボックスだけへ送る。未実装・未確認を成功扱いにしない。

## 検証

- npm test（全環境での無効・有効・未定義設定、旧フラグ、API停止順序、入力検証、SMTP・ランタイム保護）
- npm run typecheck
- npm run lint
- npm run build
- npm audit --audit-level=high
- node tests/normal-operation-http.mjs http://127.0.0.1:3216（通常起動、実メール送信なし）
- MAINTENANCE_MODE=on で別プロセスを起動し node tests/maintenance-http.mjs http://127.0.0.1:3217

## 重大な問題が見つかった場合

根拠、影響範囲、推奨対応を管理者に報告する。通常の変更や設定欠落を新たなセキュリティ事故とみなして自動停止しない。既存のFirewall、HTTPS、セキュリティヘッダー、入力検証、メール保護、ランタイムの安全確認は維持する。
