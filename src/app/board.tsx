import { Link, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { RECENT_DAYS } from '../../amplify/functions/shared/board-logic';
import { loadBoardYears, type BoardYearSummary } from '../board';
import { loadBoardAccess, type BoardAccess } from '../boardAccess';
import { lastSentAt } from '../boardDraft';
import {
  BUSY_FROM,
  FIRST_SHOWN_YEAR,
  olderDecades,
  recentDecades,
  sumYears,
  toHeat,
  type Decade,
  type Heat,
} from '../boardYears';
import { BoardClosed } from '../components/BoardClosed';
import { MemberNav } from '../components/MemberNav';
import { Button, Page, PrimaryLinkButton, TextLink, ui } from '../components/ui';
import { COLORS, SIZES } from '../hp/theme';

type State = { kind: 'loading' | 'error' } | BoardAccess;
// null は、まだ読めていない。そのあいだは年だけを出す
type Summaries = BoardYearSummary[] | null;

const RELOAD_AFTER = 5 * 60 * 1000;

// 1つの卒業年の入口。登録人数と、最近の書き込みの数を出す。色が濃いほど書き込みが多い
function YearTile({ year, own, summary }: { year: number; own: boolean; summary?: BoardYearSummary }) {
  const { members, recent } = summary ?? { members: 0, recent: 0 };
  const heat = toHeat(recent);
  const color = heat === 'busy' ? styles.onBusy : members + recent > 0 ? styles.onLight : styles.onEmpty;
  const label = [
    `${year}年卒の掲示板${own ? '（自分の卒業年）' : ''}`,
    members > 0 ? `登録${members}人` : null,
    recent > 0 ? `この${RECENT_DAYS}日の書き込み${recent}件` : null,
  ];
  return (
    <Link href={`/board-year?year=${year}`} asChild>
      <Pressable
        role="link"
        accessibilityLabel={label.filter(Boolean).join('、')}
        // asChild の中には、1つにまとめた見た目を渡す決まり
        style={StyleSheet.flatten([styles.year, members + recent > 0 && styles[heat], own && styles.own])}
      >
        <Text style={[styles.yearText, color]}>{year}</Text>
        {members > 0 ? <Text style={[styles.count, color]}>{members}人</Text> : null}
        {recent > 0 ? <Text style={[styles.count, color]}>{recent}件</Text> : null}
      </Pressable>
    </Link>
  );
}

// 1つの年代の入口。5つずつ並べると、年代がちょうど2段になる
function DecadeView(props: { decade: Decade; ownYear: number | null; summaries: Summaries }) {
  const { decade, ownYear, summaries } = props;
  const total = sumYears(summaries ?? [], decade.years);
  return (
    <View style={ui.section}>
      <View style={styles.decade}>
        <Text style={ui.itemTitle}>{decade.label}</Text>
        {summaries ? <Text style={ui.hint}>{`登録 ${total.members}人・書き込み ${total.recent}件`}</Text> : null}
      </View>
      <View style={styles.grid}>
        {decade.years.map((year) => (
          <YearTile
            key={year}
            year={year}
            own={year === ownYear}
            summary={summaries?.find((s) => s.year === year)}
          />
        ))}
      </View>
    </View>
  );
}

const LEGEND: [Heat, string][] = [
  ['none', '0件'],
  ['some', `1〜${BUSY_FROM - 1}件`],
  ['busy', `${BUSY_FROM}件以上`],
];

// 全体の合計と、色の見方
function Overview({ summaries }: { summaries: BoardYearSummary[] }) {
  const total = sumYears(summaries);
  return (
    <View style={styles.overview}>
      <Text style={ui.itemTitle}>{`登録 ${total.members}人（${total.yearsWithMembers}の卒業年）`}</Text>
      <Text style={ui.itemTitle}>{`この${RECENT_DAYS}日の書き込み ${total.recent}件`}</Text>
      <View style={ui.row}>
        {LEGEND.map(([heat, text]) => (
          <View key={heat} style={styles.legend}>
            <View style={[styles.swatch, styles[heat]]} />
            <Text style={ui.hint}>{text}</Text>
          </View>
        ))}
      </View>
      <Text style={ui.hint}>{`「人」は登録している人、「件」はこの${RECENT_DAYS}日の書き込みと返事です`}</Text>
    </View>
  );
}

function YearList({ ownYear }: { ownYear: number | null }) {
  const [showOlder, setShowOlder] = useState(ownYear !== null && ownYear < FIRST_SHOWN_YEAR);
  const [summaries, setSummaries] = useState<Summaries>(null);
  const [failed, setFailed] = useState(false);
  const loadedAt = useRef(0);

  // 年を行き来するたびには読まない。自分が書いたあとか、時間がたったときだけ読み直す
  useFocusEffect(
    useCallback(() => {
      if (loadedAt.current > lastSentAt() && Date.now() - loadedAt.current < RELOAD_AFTER) return;
      loadedAt.current = Date.now();
      loadBoardYears()
        .then((next) => {
          setSummaries(next);
          setFailed(false);
        })
        .catch(() => {
          loadedAt.current = 0;
          setFailed(true);
        });
    }, []),
  );

  const list = (decades: Decade[]) =>
    decades.map((d) => <DecadeView key={d.label} decade={d} ownYear={ownYear} summaries={summaries} />);
  return (
    <>
      {ownYear === null ? (
        <>
          <Text style={ui.body}>「自分の情報」で卒業年を登録すると、掲示板に書き込めます</Text>
          <TextLink href="/me" label="自分の情報を見る" />
        </>
      ) : (
        <PrimaryLinkButton href={`/board-year?year=${ownYear}`} label={`自分の卒業年（${ownYear}年卒）を開く`} />
      )}
      <Text style={ui.body}>どの年の掲示板も読めます。書き込めるのは、自分の卒業年だけです</Text>
      {summaries ? <Overview summaries={summaries} /> : null}
      {failed ? <Text style={ui.hint}>人数と書き込みの数を読めませんでした。掲示板は開けます</Text> : null}
      {showOlder ? (
        list(olderDecades())
      ) : (
        <View style={ui.row}>
          <Button label={`${FIRST_SHOWN_YEAR - 1}年以前の卒業年も出す`} quiet onPress={() => setShowOlder(true)} />
        </View>
      )}
      {list(recentDecades())}
      {summaries ? (
        <Text style={ui.hint}>人数は、同窓会が承認した人です。1人か2人の年は、名前の公開を選んだ人だけを数えています</Text>
      ) : null}
    </>
  );
}

// 掲示板の入口。卒業年を押すと、その年の掲示板（board-year.tsx）が開く
export default function BoardEntrance() {
  const [state, setState] = useState<State>({ kind: 'loading' });

  useEffect(() => {
    loadBoardAccess(true)
      .then(setState)
      .catch(() => setState({ kind: 'error' }));
  }, []);

  return (
    <Page footer={<MemberNav current="board" />}>
      {state.kind === 'loading' ? <Text style={ui.body}>読み込み中…</Text> : null}
      {state.kind === 'error' ? <Text style={ui.body}>読み込めませんでした。時間をおいて開き直してください</Text> : null}
      {state.kind === 'signedOut' || state.kind === 'waiting' ? <BoardClosed kind={state.kind} /> : null}
      {state.kind === 'ok' ? <YearList ownYear={state.viewer.ownYear} /> : null}
    </Page>
  );
}

const styles = StyleSheet.create({
  overview: { gap: 6, padding: 12, borderWidth: SIZES.border, borderColor: COLORS.navy, backgroundColor: COLORS.white },
  legend: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  swatch: { width: 18, height: 18, borderWidth: SIZES.border },
  decade: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  // 人も書き込みも無い年は、枠だけにして控えめに出す
  year: {
    width: '18%',
    minHeight: 72,
    paddingVertical: 8,
    alignItems: 'center',
    borderWidth: SIZES.border,
    borderColor: COLORS.line,
  },
  none: { backgroundColor: COLORS.bg, borderColor: COLORS.navy },
  some: { backgroundColor: COLORS.midNavy, borderColor: COLORS.navy },
  busy: { backgroundColor: COLORS.navy, borderColor: COLORS.navy },
  // 自分の卒業年を見つけやすくする
  own: { borderWidth: 4, borderColor: COLORS.orange, paddingVertical: 6 },
  yearText: { fontSize: 16, lineHeight: 20, fontWeight: 'bold' },
  count: { fontSize: SIZES.small, lineHeight: 18 },
  onEmpty: { color: COLORS.muted },
  onLight: { color: COLORS.navy },
  onBusy: { color: COLORS.white },
});
