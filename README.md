# PDF読み上げオフラインアプリ

完全クライアントサイド（維持費0円）で、**PDFをアップロード → テキスト抽出 → Web Speech API で読み上げ → 読み上げ箇所をハイライト** します。  
PWA 対応のため、**初回アクセス後はオフライン**でも使えます。

## 主な機能
- PDF（300ページ程度も可）を端末内で解析しテキスト化（PDF.js）
- 読み上げた文をハイライト表示（スクロール追従）
- 一時停止/再開/停止/保存/リセット
- 音声（日本語優先）・速度・音量の調整
- 進捗は `localStorage` に保存し、**同じPDF**で続きから再開可能
- PWA（`service-worker.js` & `manifest.webmanifest`）でオフライン動作

> **注意**: 音声合成はブラウザのWeb Speech API依存です（Chrome推奨）。初回のみCDNからPDF.jsを取得し、Service Workerがキャッシュします。

## 使い方（ローカル）
1. どのHTTPサーバでも構いません。例: VSCode拡張の「Live Server」、`python -m http.server` 等。
2. `index.html` にアクセスすると、Service Workerが自動登録され、以後はオフラインでも利用できます。
3. 「PDFを選ぶ」→ テキストが表示 → 「読み上げ開始」。  
   `保存` で進捗を保存、`リセット` で状態クリア。文をクリックするとその文から再生。

## デプロイ（Vercel）
1. このフォルダをGitHubにプッシュします。
2. VercelでNew Project → GitHubリポジトリを選択。
3. Frameworkは「Other」、Build/Outputはそのまま（**静的**サイト）。
4. デプロイ後のURLにアクセスすれば利用可能（初回アクセス後はオフライン動作）。

## 構成
- `index.html` … UI本体
- `style.css` … 画面スタイル
- `app.js` … ロジック（PDF抽出/分割/読み上げ/ハイライト/保存）
- `service-worker.js` … キャッシュ制御（PWA）
- `manifest.webmanifest` … PWAマニフェスト
- `icons/` … PWAアイコン

## 制限・ヒント
- 画像だけのPDF（スキャンPDF）はOCRしていないため、テキスト抽出できません。必要なら別途OCR（例：OneNote、Googleドライブ、Tesseract等）でPDF化したテキストを読み込んでください。
- ブラウザの日本語音声が見つからない場合は、OSの言語パックやChromeの音声データを有効化してください。
- 長文PDFの抽出は端末性能に依存し、多少時間がかかることがあります。

## ライセンス
MIT
