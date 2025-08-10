# 仕様

## 状態

```mermaid
stateDiagram-v2
    [*] --> エンコード前:mkv配下にファイルがある
    state1 --> state2:"ステータスを次に進める"
    state2 --> state3:"Encodeタスクを実行する"
    state3 --> 最終チェック:ステータスを次に進める
    最終チェック --> state5:"CleanUpタスクを実行する"
    state5 --> [*]: 処理完了

    state エンコード前 {
        [*] --> 初期登録: DB登録
        初期登録 --> メタデータ編集済: メタデータ編集
    }

    state エンコード済 {
        
    }

```
