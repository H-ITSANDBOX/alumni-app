import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { DELETED_TEXT } from '../../amplify/functions/shared/board-logic';
import { deleteFromBoard, loadBoard, reportPost, type BoardPage, type BoardThread } from '../board';
import { loadBoardAccess, type BoardViewer } from '../boardAccess';
import { onSent, setReplyTarget, takeSent, useHasDraft } from '../boardDraft';
import { authorLine, errorMessage } from '../boardText';
import { BoardClosed } from '../components/BoardClosed';
import { ConfirmRow } from '../components/ConfirmRow';
import { MemberNav } from '../components/MemberNav';
import { Button, Page, TextLink, ui } from '../components/ui';
import { formatDate } from '../format';
import { parseGradYear } from '../validation';

type State =
  | { kind: 'loading' | 'error' | 'signedOut' | 'waiting' }
  | { kind: 'ready'; viewer: BoardViewer; board: BoardPage };

type Post = Omit<BoardThread, 'replies'>;

// 送れたことの知らせ。返事なら、その書き込みの下に出す
type Notice = { text: string; parentId?: string };

// 読み込んだ続きが消えないように、いま出ている件数になるまで読む
async function loadPages(year: number, atLeast: number): Promise<BoardPage> {
  let board = await loadBoard(year);
  while (board.nextToken && board.threads.length < atLeast) {
    const more = await loadBoard(year, board.nextToken);
    board = { ...more, threads: [...board.threads, ...more.threads] };
  }
  return board;
}

type PostViewProps = {
  post: Post;
  isAdmin: boolean;
  // 自分の卒業年ではない掲示板を見ている
  readOnly: boolean;
  onDeleted: (id: string) => void;
};

// 書き込み1つ分。自分のもの（会長はどれでも）は消せて、他人のものは通報できる
function PostView({ post, isAdmin, readOnly, onDeleted }: PostViewProps) {
  const [confirming, setConfirming] = useState<'delete' | 'report' | null>(null);
  const [busy, setBusy] = useState(false);
  const [reported, setReported] = useState(false);
  const [message, setMessage] = useState('');

  if (post.deleted) return <Text style={ui.hint}>{post.body}</Text>;

  const run = async () => {
    setBusy(true);
    setMessage('');
    try {
      if (confirming === 'delete') {
        await deleteFromBoard(post.id);
        onDeleted(post.id);
      } else {
        await reportPost(post.id);
        setReported(true);
      }
      setConfirming(null);
    } catch (e) {
      setMessage(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const author = authorLine(post);
  const canDelete = post.mine || isAdmin;
  // 会長は、ほかの年では通報せずに自分で消せる
  const canReport = !post.mine && !reported && !(isAdmin && readOnly);
  return (
    <View style={styles.post}>
      <View style={styles.byline}>
        {author ? <Text style={[ui.date, styles.author]}>{author}</Text> : null}
        <Text style={ui.date}>{formatDate(post.createdAt)}</Text>
      </View>
      <Text style={ui.body}>{post.body}</Text>
      {reported ? <Text style={ui.message}>同窓会に知らせました</Text> : null}
      {confirming ? (
        <ConfirmRow
          question={confirming === 'delete' ? 'この書き込みを消しますか？' : 'この書き込みを同窓会に通報しますか？'}
          yes={confirming === 'delete' ? '消す' : '通報する'}
          danger={confirming === 'delete'}
          busy={busy}
          onYes={run}
          onNo={() => setConfirming(null)}
        />
      ) : (
        <View style={ui.row}>
          {canDelete ? <Button label="消す" onPress={() => setConfirming('delete')} /> : null}
          {canReport ? <Button label="通報する" quiet onPress={() => setConfirming('report')} /> : null}
        </View>
      )}
      {message ? <Text style={ui.error}>{message}</Text> : null}
    </View>
  );
}

type BoardViewProps = {
  year: number;
  board: BoardPage;
  viewer: BoardViewer;
  notice: Notice | null;
  onChange: (next: BoardPage) => void;
};

// 書きかけが残っていることを、書くボタンの横に出す
function DraftMark({ parentId }: { parentId?: string }) {
  return useHasDraft(parentId) ? <Text style={ui.hint}>書きかけがあります</Text> : null;
}

// 読む画面。書くのは board-write.tsx
function BoardView(props: BoardViewProps) {
  const { year } = props;
  const { threads, nextToken } = props.board;
  const { isAdmin, ownYear } = props.viewer;
  const { notice } = props;
  // 書けるのは自分の卒業年だけ
  const readOnly = year !== ownYear;
  const [busy, setBusy] = useState(false);
  const [moreError, setMoreError] = useState('');

  const reply = (post: Post) => {
    setReplyTarget(post);
    router.push(`/board-write?replyTo=${encodeURIComponent(post.id)}`);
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
      const page = await loadBoard(year, nextToken);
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
      {readOnly ? (
        <Text style={ui.body}>{`この年は読むだけです。書き込めるのは、${year}年卒の会員だけです`}</Text>
      ) : (
        <View style={ui.row}>
          <Button label="書き込む" onPress={() => router.push('/board-write')} />
          <DraftMark />
        </View>
      )}
      {notice && !notice.parentId ? <Text style={ui.message}>{notice.text}</Text> : null}
      {threads.length === 0 ? (
        <Text style={ui.body}>
          {readOnly ? 'この年の書き込みはまだありません' : 'まだ書き込みはありません。最初のひとことをどうぞ'}
        </Text>
      ) : null}
      {threads.map((t) => (
        <View key={t.id} style={ui.item}>
          <PostView post={t} isAdmin={isAdmin} readOnly={readOnly} onDeleted={markDeleted} />
          {t.replies.map((r) => (
            <View key={r.id} style={styles.reply}>
              <PostView post={r} isAdmin={isAdmin} readOnly={readOnly} onDeleted={markDeleted} />
            </View>
          ))}
          {notice?.parentId === t.id ? <Text style={ui.message}>{notice.text}</Text> : null}
          {t.deleted || readOnly ? null : (
            <View style={ui.row}>
              <Button label="返事を書く" onPress={() => reply(t)} />
              <DraftMark parentId={t.id} />
            </View>
          )}
        </View>
      ))}
      {nextToken ? <Button label="続きを読む" onPress={loadMore} disabled={busy} /> : null}
      {moreError ? <Text style={ui.error}>{moreError}</Text> : null}
    </>
  );
}

function YearBoard({ year }: { year: number }) {
  const [state, setState] = useState<State>({ kind: 'loading' });
  const [notice, setNotice] = useState<Notice | null>(null);
  // いま出ている書き込みの件数
  const shown = useRef(0);
  shown.current = state.kind === 'ready' ? state.board.threads.length : 0;

  // 書く画面から戻ったとき（送っているあいだに戻ったときは、送れたとき）に、新しい書き込みを出す
  useFocusEffect(
    useCallback(() => {
      const refresh = () => {
        const sent = takeSent();
        if (!sent) return setNotice(null);
        const { parentId } = sent;
        const text = parentId ? '返事を送りました' : '書き込みました';
        setNotice({ text, parentId });
        loadPages(year, shown.current)
          .then((board) => setState((now) => (now.kind === 'ready' ? { ...now, board } : now)))
          .catch(() => setNotice({ text: `${text}。開き直すと表示されます`, parentId }));
      };
      refresh();
      return onSent(refresh);
    }, [year]),
  );

  useEffect(() => {
    async function load(): Promise<State> {
      const access = await loadBoardAccess(true);
      if (access.kind !== 'ok') return access;
      const board = await loadBoard(year);
      // ちがう年の書き込みを、この年のものとして見せない
      if (board.year !== year) throw new Error('頼んだ年とちがう掲示板が返りました');
      return { kind: 'ready', viewer: access.viewer, board };
    }
    load()
      .then(setState)
      .catch(() => setState({ kind: 'error' }));
  }, [year]);

  return (
    <>
      {state.kind === 'loading' ? <Text style={ui.body}>読み込み中…</Text> : null}
      {state.kind === 'error' ? <Text style={ui.body}>読み込めませんでした。時間をおいて開き直してください</Text> : null}
      {state.kind === 'signedOut' || state.kind === 'waiting' ? <BoardClosed kind={state.kind} /> : null}
      {state.kind === 'ready' ? (
        <BoardView
          year={year}
          board={state.board}
          viewer={state.viewer}
          notice={notice}
          onChange={(board) => setState({ ...state, board })}
        />
      ) : null}
      {state.kind === 'ready' ? (
        <View style={ui.row}>
          <Button label="ほかの卒業年を選ぶ" quiet onPress={() => router.dismissTo('/board')} />
        </View>
      ) : null}
    </>
  );
}

// 1つの卒業年の掲示板。年は入口（board.tsx）で選ぶ
export default function BoardYear() {
  const params = useLocalSearchParams<{ year?: string }>();
  const year = parseGradYear(params.year ?? '');
  return (
    <Page footer={<MemberNav current="board" />}>
      {year === null ? (
        <>
          <Text style={ui.body}>卒業年を選び直してください</Text>
          <TextLink href="/board" label="卒業年の掲示板へ" />
        </>
      ) : (
        <YearBoard key={year} year={year} />
      )}
    </Page>
  );
}

const styles = StyleSheet.create({
  post: { gap: 6 },
  // 日付を別の文字にして、狭い画面では途中で折り返さずに次の行へ送る
  byline: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 8 },
  author: { flexShrink: 1 },
  // 返事は字下げする
  reply: { marginLeft: 24 },
});
