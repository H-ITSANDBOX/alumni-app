import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { checkText, POST_MAX } from '../../amplify/functions/shared/board-logic';
import { postToBoard } from '../board';
import { loadBoardAccess, type BoardAccess } from '../boardAccess';
import { getDraft, getReplyTarget, markSent, setDraft, type ReplyTarget } from '../boardDraft';
import { authorLine, errorMessage, REASONS } from '../boardText';
import { BoardClosed } from '../components/BoardClosed';
import { MemberNav } from '../components/MemberNav';
import { Button, Field, Page, TextLink, ui } from '../components/ui';
import { formatDate } from '../format';
import { COLORS, SIZES } from '../hp/theme';

type Access = { kind: 'loading' | 'error' } | BoardAccess;

function Form({ year, target }: { year: number; target: ReplyTarget | null }) {
  const parentId = target?.id;
  // 前に書きかけたものがあれば、続きから書ける
  const [body, setBody] = useState(() => getDraft(parentId));
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const open = useRef(true);
  useEffect(() => {
    open.current = true;
    return () => {
      open.current = false;
    };
  }, []);

  // 読む画面に戻る。履歴に無いとき（この画面を直接開いたとき）は、その年の掲示板を開く
  const toBoard = () => router.dismissTo(`/board-year?year=${year}`);

  const change = (text: string) => {
    setBody(text);
    setDraft(text, parentId);
  };

  const submit = async () => {
    const problem = checkText(body, POST_MAX);
    setMessage(problem ? REASONS[problem] : '');
    if (problem) return;
    setBusy(true);
    try {
      await postToBoard(body, parentId);
    } catch (e) {
      // 入力は残す
      setMessage(errorMessage(e));
      setBusy(false);
      return;
    }
    markSent(parentId);
    // 送っているあいだに自分で戻った人は、動かさない
    if (open.current) toBoard();
  };

  return (
    <View style={ui.section}>
      <Text style={ui.title}>{year}年卒の掲示板</Text>
      {target ? (
        <View style={styles.quote}>
          <Text style={ui.itemTitle}>この書き込みに返事をします</Text>
          <Text style={ui.date}>{authorLine(target)}</Text>
          <Text style={ui.date}>{formatDate(target.createdAt)}</Text>
          <Text style={ui.body}>{target.body}</Text>
        </View>
      ) : null}
      <Text style={ui.body}>書き込むと、ほかの卒業年を含む会員全員に、名前・卒業年・ゼミが見えます</Text>
      <Field
        label={target ? '返事' : '書き込み'}
        hint={`${POST_MAX}字まで`}
        value={body}
        onChangeText={change}
        multiline
      />
      {message ? <Text style={ui.error}>{message}</Text> : null}
      <View style={ui.row}>
        <Button label={target ? '返事を送る' : '書き込む'} onPress={submit} disabled={busy} />
        <Button label="掲示板に戻る" quiet onPress={toBoard} disabled={busy} />
      </View>
      <Text style={ui.hint}>掲示板に戻っても、書きかけは残ります。アプリやページを閉じるか、ログアウトすると消えます</Text>
    </View>
  );
}

// 掲示板に書く画面。replyTo が付いていれば、その書き込みへの返事
export default function BoardWrite() {
  const { replyTo } = useLocalSearchParams<{ replyTo?: string }>();
  const target = replyTo ? getReplyTarget(replyTo) : null;
  const [access, setAccess] = useState<Access>({ kind: 'loading' });

  useEffect(() => {
    loadBoardAccess(false)
      .then(setAccess)
      .catch(() => setAccess({ kind: 'error' }));
  }, []);

  // 書けるのは自分の卒業年だけ（裏側も、自分の年にだけ書く）
  const year = access.kind === 'ok' ? access.viewer.ownYear : null;
  return (
    <Page footer={<MemberNav current="board" />}>
      {access.kind === 'loading' ? <Text style={ui.body}>読み込み中…</Text> : null}
      {access.kind === 'error' ? <Text style={ui.body}>読み込めませんでした。時間をおいて開き直してください</Text> : null}
      {access.kind === 'signedOut' || access.kind === 'waiting' ? <BoardClosed kind={access.kind} /> : null}
      {access.kind === 'ok' && year === null ? (
        <>
          <Text style={ui.body}>「自分の情報」で卒業年を登録すると、掲示板に書き込めます</Text>
          <TextLink href="/me" label="自分の情報を見る" />
        </>
      ) : null}
      {year !== null && replyTo && !target ? (
        <>
          <Text style={ui.body}>返事をする書き込みを、掲示板から選び直してください</Text>
          <TextLink href="/board" label="卒業年の掲示板へ" />
        </>
      ) : null}
      {year !== null && (!replyTo || target) ? <Form key={replyTo ?? ''} year={year} target={target} /> : null}
    </Page>
  );
}

const styles = StyleSheet.create({
  // 返事をする相手の書き込みを、入力と見分けられるように出す
  quote: { gap: 4, borderWidth: SIZES.border, borderColor: COLORS.navy, backgroundColor: COLORS.white, padding: 12 },
});
