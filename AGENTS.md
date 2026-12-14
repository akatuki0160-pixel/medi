# メディサーブのサイト編集

HTML、CSS、画像、JavaScript は `public/` にあります。

- テストサイトは https://medi.test-page.tokyo/ です。`main` の `public/` を更新すると「Publish to ConoHa」が配信します。
- 本番サイトは https://mediserv.jp/ です。`production` を更新すると「Publish to mediserv.jp」がエックスサーバーに配信します。
- テストのみの依頼では `production` を更新しません。本番への反映時は、本番の前回公開分との差分を確認し、未承認の変更が混じらないようにします。ブランチの強制更新はしません。
- 本番への配信は、対象ドメインの公開フォルダ専用のサブFTPを使用します。接続情報は GitHub Actions の Secrets に置き、ファイルに記載しません。管理外のファイルやメール、DNS の設定は変更しません。
- 公開完了を報告する前に、対象の GitHub Actions の成功と公開URLの変更箇所を確認します。表示の修正ではPC・スマホ両方を確認します。
