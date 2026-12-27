import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { checkText, DELETED_TEXT, POST_MAX } from '../../amplify/functions/shared/board-logic';
import { getSession } from '../auth';
import { deleteFromBoard, loadBoard, postToBoard, reportPost, type BoardPage, type BoardThread } from '../board';
import { ConfirmRow } from '../components/ConfirmRow';
import { Button, Field, Page, TextLink, ui } from '../components/ui';
import { formatDate } from '../format';

type State =
  | { kind: 'loading' | 'error' | 'signedOut' | 'waiting' | 'noYear' }
  | { kind: 'ready'; year: number; threads: BoardThread[]; nextToken: string | null };

type Post = Omit<BoardThread, 'replies'>;

const RETRY = 'できませんでした。もう一度押してください';
// 裏側が断った理由を、画面に出す日本語にする
const REASONS: Record<string, string> = {
  empty: '本文を入力してください',
  tooLong: `${POST_MAX}字までにしてください`,
  badParent: '返事を付けられませんでした。開き直して確かめてください',
  notFound: '書き込みが見つかりませんでした。開き直して確かめてください',
  notAllowed: 'この操作はできません',
};
const errorMessage = (e: unknown) => (e instanceof Error && REASONS[e.message]) || RETRY;

function toReady({ year, threads, nextToken }: BoardPage): State {
  return year === null ? { kind: 'noYear' } : { kind: 'ready', year, threads, nextToken };
}

// 書き込みと返事の欄。send が成功したら空にする
function PostForm(props: {
  label: string;
  button: string;
  send: (body: string) => Promise<void>;
  onCancel?: () => void;
}) {
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  const submit = async () => {
    const problem = checkText(body, POST_MAX);
    setMessage(problem ? REASONS[problem] : '');
    if (problem) return;
    setBusy(true);
    try {
      await props.send(body);
      setBody('');
    } catch (e) {
      setMessage(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={ui.section}>
      <Field label={props.label} hint={`${POST_MAX}字まで`} value={body} onChangeText={setBody} multiline />
      <View style={ui.row}>
        <Button label={props.button} onPress={submit} disabled={busy} />
        {props.onCancel ? <Button label="やめる" onPress={props.onCancel} disabled={busy} /> : null}
      </View>
      {message ? <Text style={ui.error}>{message}</Text> : null}
    </View>
  );
}

// 書き込み1つ分。自分のものは消せて、他人のものは通報できる
function PostView({ post, onDeleted }: { post: Post; onDeleted: (id: string) => void }) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [reported, setReported] = useState(false);
  const [message, setMessage] = useState('');

  if (post.deleted) return <Text style={ui.hint}>{post.body}</Text>;

  const run = async () => {
    setBusy(true);
    setMessage('');
    try {
      if (post.mine) {
        await deleteFromBoard(post.id);
        onDeleted(post.id);
      } else {
        await reportPost(post.id);
        setReported(true);
      }
      setConfirming(false);
    } catch (e) {
      setMessage(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const author = post.authorName
    ? `${post.authorName}（${post.authorGradYear}年卒・${post.authorSeminar}） `
    : '';
  const action = post.mine ? '消す' : '通報する';
  return (
    <View style={styles.post}>
      <Text style={ui.date}>{`${author}${formatDate(post.createdAt)}`}</Text>
      <Text style={ui.body}>{post.body}</Text>
      {reported ? (
        <Text style={ui.message}>会長に知らせました</Text>
      ) : confirming ? (
        <ConfirmRow
          question={post.mine ? 'この書き込みを消しますか？' : 'この書き込みを会長に通報しますか？'}
          yes={action}
          danger={post.mine}
          busy={busy}
          onYes={run}
          onNo={() => setConfirming(false)}
        />
      ) : (
        <View style={ui.row}>
          <Button label={action} onPress={() => setConfirming(true)} />
        </View>
      )}
      {message ? <Text style={ui.error}>{message}</Text> : null}
    </View>
  );
}

function BoardView(props: { board: Extract<State, { kind: 'ready' }>; onChange: (next: State) => void }) {
  const { year, threads, nextToken } = props.board;
  // 返事の欄を開いている書き込み
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [moreError, setMoreError] = useState('');

  // 送れたら読み直す。読み直しだけの失敗は、送り直して二重にならないように分けて知らせる
  const send = async (body: string, parentId?: string) => {
    setNotice('');
    await postToBoard(body, parentId);
    setReplyTo(null);
    try {
      props.onChange(toReady(await loadBoard()));
    } catch {
      setNotice('書き込みました。開き直すと表示されます');
    }
  };

  // 読み込んだ続きが消えないように、読み直さずに画面の中だけを直す
  const markDeleted = (id: string) => {
    const erase = <T extends Post>(p: T): T =>
      p.id === id ? { ...p, body: DELETED_TEXT, deleted: true, mine: false, authorName: '' } : p;
    props.onChange({
      ...props.board,
      threads: threads.map((t) => ({ ...erase(t), replies: t.replies.map(erase) })),
    });
  };

  const loadMore = async () => {
    if (!nextToken) return;
    setBusy(true);
    setMoreError('');
    try {
      const page = await loadBoard(undefined, nextToken);
      props.onChange({ ...props.board, threads: [...threads, ...page.threads], nextToken: page.nextToken });
    } catch {
      setMoreError('読み込めませんでした。もう一度押してください');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Text style={ui.title}>{year}年卒の掲示板</Text>
      <Text style={ui.body}>書き込むと、同じ卒業年の会員に名前が見えます</Text>
      <PostForm label="書き込み" button="書き込む" send={(body) => send(body)} />
      {notice ? <Text style={ui.message}>{notice}</Text> : null}
      {threads.length === 0 ? <Text style={ui.body}>まだ書き込みはありません。最初のひとことをどうぞ</Text> : null}
      {threads.map((t) => (
        <View key={t.id} style={ui.item}>
          <PostView post={t} onDeleted={markDeleted} />
          {t.replies.map((r) => (
            <View key={r.id} style={styles.reply}>
              <PostView post={r} onDeleted={markDeleted} />
            </View>
          ))}
          {t.deleted ? null : replyTo === t.id ? (
            <View style={styles.reply}>
              <PostForm
                label="返事"
                button="返事を送る"
                send={(body) => send(body, t.id)}
                onCancel={() => setReplyTo(null)}
              />
            </View>
          ) : (
            <View style={ui.row}>
              <Button label="返事を書く" onPress={() => setReplyTo(t.id)} />
            </View>
          )}
        </View>
      ))}
      {nextToken ? <Button label="続きを読む" onPress={loadMore} disabled={busy} /> : null}
      {moreError ? <Text style={ui.error}>{moreError}</Text> : null}
    </>
  );
}

export default function Board() {
  const [state, setState] = useState<State>({ kind: 'loading' });

  useEffect(() => {
    // 読めるかどうかは裏側が決める。ここでは、読めない人に理由を出すために確かめる
    async function load(): Promise<State> {
      const { signedIn, groups } = await getSession(true);
      if (!signedIn) return { kind: 'signedOut' };
      if (!groups.includes('members') && !groups.includes('admins')) return { kind: 'waiting' };
      return toReady(await loadBoard());
    }
    load()
      .then(setState)
      .catch(() => setState({ kind: 'error' }));
  }, []);

  return (
    <Page>
      {state.kind === 'loading' ? <Text>読み込み中…</Text> : null}
      {state.kind === 'error' ? <Text>読み込めませんでした。時間をおいて開き直してください</Text> : null}
      {state.kind === 'signedOut' ? (
        <>
          <Text style={ui.body}>掲示板は、承認された卒業生だけが見られます</Text>
          <TextLink href="/login" label="ログイン" />
        </>
      ) : null}
      {state.kind === 'waiting' ? (
        <>
          <Text style={ui.body}>会長の承認をお待ちください</Text>
          <TextLink href="/me" label="自分の情報を見る" />
        </>
      ) : null}
      {state.kind === 'noYear' ? (
        <>
          <Text style={ui.body}>「自分の情報」で卒業年を登録すると、掲示板を使えます</Text>
          <TextLink href="/me" label="自分の情報を見る" />
        </>
      ) : null}
      {state.kind === 'ready' ? <BoardView board={state} onChange={setState} /> : null}
    </Page>
  );
}

const styles = StyleSheet.create({
  post: { gap: 6 },
  // 返事は字下げする
  reply: { marginLeft: 24 },
});
