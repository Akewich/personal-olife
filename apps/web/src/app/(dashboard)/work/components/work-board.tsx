'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, useTransition, type FormEvent } from 'react';
import { DatePicker } from '@/components/ui/date-picker';
import { todayInBangkok } from '@/lib/finance/week';
import { Pencil, Plus, RefreshCw } from 'lucide-react';
import { Overview } from '@/components/layout/overview';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Field, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { Spinner } from '@/components/ui/spinner';
import {
  Choice,
  DeleteButton,
  Editor,
  Empty,
  Search,
  WriteStatus,
  useOnline,
  useWrite,
} from '@/components/workspace';
import { th } from '@/i18n/th';
import type { Change, TaskFields } from '@/types/work';
import type { Goal, Task, Workspace } from '@/types/work/contracts';
import { saveWork } from '../action';

type Draft =
  { kind: 'task'; draft: TaskFields; original?: Task } | { kind: 'goal'; draft: string; original?: Goal };

const emptyTask: TaskFields = { title: '', dueDate: null, goalId: null, completed: false };
const dateFormat = new Intl.DateTimeFormat('th-TH', { day: 'numeric', month: 'short', timeZone: 'UTC' });

export function WorkBoard({ workspace: initialWorkspace }: { workspace: Workspace }) {
  const router = useRouter();
  const [workspace, setWorkspace] = useState(initialWorkspace);
  const online = useOnline();
  const [refreshing, startRefresh] = useTransition();
  const [editor, setEditor] = useState<Draft>();
  const [invalid, setInvalid] = useState(false);
  const titleInput = useRef<HTMLInputElement>(null);
  const [conflict, setConflict] = useState(false);
  const [query, setQuery] = useState('');
  const [goalQuery, setGoalQuery] = useState('');
  const [status, setStatus] = useState('all');
  const [order, setOrder] = useState('default');

  useEffect(() => {
    setWorkspace(initialWorkspace);
  }, [initialWorkspace]);

  function reload() {
    startRefresh(() => router.refresh());
  }

  const write = useWrite<Change, Workspace | null>(
    (change, requestId) => saveWork({ requestId, change }),
    (data) => {
      if (data) setWorkspace(data);
      else reload();
      setEditor(undefined);
      setConflict(false);
    },
    (failure) => {
      if (failure.reason !== 'conflict') return;
      setConflict(Boolean(editor));
      if (failure.latest) setWorkspace(failure.latest);
      else reload();
    },
  );

  function openEditor(next?: Draft) {
    setEditor(next);
    setConflict(false);
    setInvalid(false);
    write.clear();
  }

  function newTask() {
    openEditor({ kind: 'task', draft: emptyTask });
  }

  function newGoal() {
    openEditor({ kind: 'goal', draft: '' });
  }

  const title = editor?.kind === 'task' ? editor.draft.title : (editor?.draft ?? '');
  const dirty =
    title !== (editor?.original?.title ?? '') ||
    (editor?.kind === 'task' &&
      (editor.draft.dueDate !== (editor.original?.dueDate ?? null) ||
        editor.draft.goalId !== (editor.original?.goalId ?? null)));

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editor || conflict || refreshing || write.blocked) return;
    if (!title.trim()) {
      setInvalid(true);
      titleInput.current?.focus();
      return;
    }
    const current = editor.original;
    if (editor.kind === 'goal') {
      write.run(
        current
          ? { type: 'updateGoal', id: current.id, version: current.version, title: title.trim() }
          : { type: 'createGoal', title: title.trim() },
      );
    } else {
      const { dueDate, goalId, completed } = editor.draft;
      const task = { title: title.trim(), dueDate, goalId, completed };
      write.run(
        current
          ? { type: 'updateTask', id: current.id, version: current.version, task }
          : { type: 'createTask', task },
      );
    }
  }

  function acceptLatest() {
    if (!editor || !workspace) return;
    if (editor.kind === 'task') {
      const original = workspace.tasks.find((task) => task.id === editor.original?.id);
      if (editor.original && !original) return;
      const draft =
        original && editor.original
          ? {
              title: editor.draft.title === editor.original.title ? original.title : editor.draft.title,
              dueDate:
                editor.draft.dueDate === editor.original.dueDate ? original.dueDate : editor.draft.dueDate,
              goalId: editor.draft.goalId === editor.original.goalId ? original.goalId : editor.draft.goalId,
              completed: original.completed,
            }
          : editor.draft;
      const goalId = workspace.goals.some((goal) => goal.id === draft.goalId) ? draft.goalId : null;
      setEditor({ ...editor, original, draft: { ...draft, goalId } });
    } else {
      const original = workspace.goals.find((goal) => goal.id === editor.original?.id);
      if (!original) return;
      const draft = editor.draft === editor.original?.title ? original.title : editor.draft;
      setEditor({ ...editor, original, draft });
    }
    setConflict(false);
    write.clear();
  }

  const { goals, tasks } = workspace;
  const complete = tasks.filter((task) => task.completed).length;
  const latestTask =
    editor?.kind === 'task' ? tasks.find((task) => task.id === editor.original?.id) : undefined;
  const latestGoal =
    editor?.kind === 'goal' ? goals.find((goal) => goal.id === editor.original?.id) : undefined;
  const latest = latestTask ?? latestGoal;

  const blocked = write.blocked || refreshing;
  const goalNames = new Map(goals.map((goal) => [goal.id, goal.title]));
  const search = query.trim().toLocaleLowerCase('th');
  const visibleTasks = tasks.filter((task) => {
    if (status !== 'all' && task.completed !== (status === 'done')) return false;
    const goal = task.goalId && goalNames.get(task.goalId);
    return (
      task.title.toLocaleLowerCase('th').includes(search) || goal?.toLocaleLowerCase('th').includes(search)
    );
  });
  if (order === 'title') visibleTasks.sort((a, b) => a.title.localeCompare(b.title, 'th', { numeric: true }));
  if (order === 'due')
    visibleTasks.sort((a, b) => (a.dueDate ?? '9999-12-31').localeCompare(b.dueDate ?? '9999-12-31'));
  const goalSearch = goalQuery.trim().toLocaleLowerCase('th');
  const visibleGoals = goals.filter((goal) => goal.title.toLocaleLowerCase('th').includes(goalSearch));
  const titleLabel = editor?.kind === 'task' ? th.taskName : th.goalName;

  return (
    <div className="board">
      <header className="board-heading">
        <h1>{th.work}</h1>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="icon"
            onClick={reload}
            disabled={!online || write.busy || refreshing}
            title={th.reload}
            aria-label={refreshing ? 'กำลังโหลดข้อมูลล่าสุด' : th.reload}
            aria-busy={refreshing}
          >
            {refreshing ? <Spinner aria-hidden /> : <RefreshCw />}
          </Button>
          <span role="status" className="sr-only">
            {refreshing && 'กำลังโหลดข้อมูลล่าสุด'}
          </span>
          <Button data-create="" disabled={blocked} onClick={newTask}>
            <Plus />
            {th.newTask}
          </Button>
        </div>
      </header>
      <Overview
        items={[
          { label: 'งานที่ต้องทำ', value: tasks.length - complete, icon: 'work' },
          { label: 'เสร็จแล้ว', value: complete, icon: 'done' },
          { label: 'เป้าหมายทั้งหมด', value: goals.length, icon: 'goal' },
        ]}
      />
      {editor ? (
        <Editor
          title={(editor.original ? th.edit : th.create) + (editor.kind === 'task' ? th.task : th.goal)}
          dirty={dirty}
          busy={write.busy}
          onClose={() => openEditor()}
        >
          <form onSubmit={submit} noValidate className="grid min-w-0 gap-4">
            <fieldset disabled={write.busy} className="grid min-w-0 gap-4">
              <Field>
                <FieldLabel htmlFor="work-title">{titleLabel}</FieldLabel>
                <Input
                  autoFocus
                  id="work-title"
                  ref={titleInput}
                  value={title}
                  required
                  maxLength={160}
                  aria-invalid={invalid}
                  aria-describedby={invalid ? 'work-title-error' : undefined}
                  onChange={(event) => {
                    const value = event.target.value;
                    setInvalid(false);
                    setEditor(
                      editor.kind === 'task'
                        ? { ...editor, draft: { ...editor.draft, title: value } }
                        : { ...editor, draft: value },
                    );
                  }}
                />
                {invalid && <FieldError id="work-title-error">กรุณาระบุ{titleLabel}</FieldError>}
              </Field>
              {editor.kind === 'task' && (
                <>
                  <Field>
                    <span className="text-sm font-medium">{th.dueDate}</span>
                    <DatePicker
                      label={th.dueDate}
                      today={todayInBangkok()}
                      value={editor.draft.dueDate ?? ''}
                      optional
                      onChange={(value) =>
                        setEditor({ ...editor, draft: { ...editor.draft, dueDate: value || null } })
                      }
                    />
                  </Field>
                  <Field>
                    <span className="text-sm font-medium">{th.goal}</span>
                    <Choice
                      label={th.goal}
                      value={editor.draft.goalId ?? 'none'}
                      options={[
                        ['none', th.noGoal],
                        ...goals.map((goal): [string, string] => [goal.id, goal.title]),
                      ]}
                      onChange={(value) =>
                        setEditor({
                          ...editor,
                          draft: { ...editor.draft, goalId: value === 'none' ? null : value },
                        })
                      }
                    />
                  </Field>
                </>
              )}
              {conflict && (
                <div role="status" className="grid gap-2 rounded-md bg-muted p-3 text-sm wrap-anywhere">
                  {refreshing ? (
                    <Spinner aria-label="กำลังโหลดข้อมูลล่าสุด" />
                  ) : (
                    <>
                      {latest && (
                        <p>
                          {th.latest} · {latest.title}
                          {latestTask && (
                            <>
                              {' '}
                              · {latestTask.completed ? 'เสร็จแล้ว' : 'ยังไม่เสร็จ'} ·{' '}
                              {latestTask.dueDate ? formatDate(latestTask.dueDate) : 'ไม่มีกำหนด'}
                              {' · '}
                              {goalNames.get(latestTask.goalId ?? '') ?? th.noGoal}
                            </>
                          )}
                        </p>
                      )}
                      {editor.original && !latest ? (
                        th.removed
                      ) : (
                        <Button variant="outline" type="button" onClick={acceptLatest}>
                          {th.useLatest}
                        </Button>
                      )}
                    </>
                  )}
                </div>
              )}
              <Button type="submit" disabled={blocked || conflict}>
                {write.busy ? (
                  <>
                    <Spinner aria-hidden />
                    {th.saving}
                  </>
                ) : (
                  th.save
                )}
              </Button>
            </fieldset>
            <WriteStatus write={write} />
          </form>
        </Editor>
      ) : (
        <WriteStatus write={write} />
      )}
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Card className="min-w-0 gap-4 p-4 sm:p-6" role="region" aria-labelledby="tasks-heading">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="tasks-heading">{th.task}</h2>
            <span className="text-sm text-muted-foreground">
              งานทั้งหมด · {th.done(complete, tasks.length)}
            </span>
          </div>
          <Search label="ค้นหางานหรือเป้าหมาย" value={query} onChange={setQuery} />
          <div className="flex flex-wrap gap-2">
            <Choice
              label="สถานะงาน"
              value={status}
              onChange={setStatus}
              options={[
                ['all', 'ทุกสถานะ'],
                ['open', 'ยังไม่เสร็จ'],
                ['done', 'เสร็จแล้ว'],
              ]}
            />
            <Choice
              label="เรียงงาน"
              value={order}
              onChange={setOrder}
              options={[
                ['default', 'ลำดับเดิม'],
                ['title', 'เรียงตามชื่อ'],
                ['due', 'ครบกำหนดก่อน'],
              ]}
            />
          </div>
          {visibleTasks.length ? (
            <ul className="divide-y">
              {visibleTasks.map((task) => {
                const goal = task.goalId && goalNames.get(task.goalId);
                const toggling = write.pending === 'toggle-' + task.id;
                return (
                  <li key={task.id} className="flex items-center gap-2 py-3">
                    <div className="relative grid size-11 shrink-0 place-items-center">
                      <Checkbox
                        checked={task.completed}
                        disabled={blocked}
                        aria-label={th.completeLabel(task.title)}
                        className={'size-5 after:absolute after:inset-0' + (toggling ? ' invisible' : '')}
                        onCheckedChange={() =>
                          write.run(
                            {
                              type: 'updateTask',
                              id: task.id,
                              version: task.version,
                              task: {
                                title: task.title,
                                dueDate: task.dueDate,
                                goalId: task.goalId,
                                completed: !task.completed,
                              },
                            },
                            'toggle-' + task.id,
                          )
                        }
                      />
                      {toggling && (
                        <Spinner className="absolute" aria-label={'กำลังเปลี่ยนสถานะ ' + task.title} />
                      )}
                    </div>
                    <div className="min-w-0 flex-1 wrap-anywhere">
                      <span className={task.completed ? 'text-muted-foreground line-through' : undefined}>
                        {task.title}
                      </span>
                      {(task.dueDate || goal) && (
                        <p className="text-sm text-muted-foreground">
                          {[task.dueDate && formatDate(task.dueDate), goal].filter(Boolean).join(' · ')}
                        </p>
                      )}
                    </div>
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label={th.edit + ' ' + task.title}
                      disabled={blocked}
                      onClick={() => openEditor({ kind: 'task', draft: task, original: task })}
                    >
                      <Pencil />
                    </Button>
                    <DeleteButton
                      label={th.delete + ' ' + task.title}
                      message={th.confirmTaskDelete(task.title)}
                      disabled={blocked}
                      busy={write.pending === 'delete-task-' + task.id}
                      onConfirm={() =>
                        write.run(
                          { type: 'deleteTask', id: task.id, version: task.version },
                          'delete-task-' + task.id,
                        )
                      }
                    />
                  </li>
                );
              })}
            </ul>
          ) : tasks.length ? (
            <Empty
              text="ไม่พบงานที่ตรงกับตัวกรอง"
              action="ล้างตัวกรอง"
              onClick={() => {
                setQuery('');
                setStatus('all');
              }}
            />
          ) : (
            <Empty text={th.noTasks} action={th.newTask} onClick={newTask} disabled={blocked} />
          )}
        </Card>
        <Card className="min-w-0 gap-4 p-4 sm:p-6" role="region" aria-labelledby="goals-heading">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="goals-heading">{th.goal}</h2>
            <Button variant="outline" disabled={blocked} onClick={newGoal}>
              <Plus />
              {th.newGoal}
            </Button>
          </div>
          <Search label="ค้นหาชื่อเป้าหมาย" value={goalQuery} onChange={setGoalQuery} />
          {visibleGoals.length ? (
            <ul className="divide-y">
              {visibleGoals.map((goal) => {
                const linked = tasks.filter((task) => task.goalId === goal.id);
                const finished = linked.filter((task) => task.completed).length;
                return (
                  <li key={goal.id} className="grid gap-2 py-3">
                    <div className="flex items-center gap-2">
                      <strong className="min-w-0 flex-1 font-medium wrap-anywhere">{goal.title}</strong>
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label={th.edit + ' ' + goal.title}
                        disabled={blocked}
                        onClick={() => openEditor({ kind: 'goal', draft: goal.title, original: goal })}
                      >
                        <Pencil />
                      </Button>
                      <DeleteButton
                        label={th.delete + ' ' + goal.title}
                        message={th.confirmGoalDelete(goal.title)}
                        disabled={blocked}
                        busy={write.pending === 'delete-goal-' + goal.id}
                        onConfirm={() =>
                          write.run(
                            { type: 'deleteGoal', id: goal.id, version: goal.version },
                            'delete-goal-' + goal.id,
                          )
                        }
                      />
                    </div>
                    {linked.length > 0 && (
                      <Progress
                        aria-label={th.progressLabel(goal.title)}
                        value={Math.round((finished * 100) / linked.length)}
                      />
                    )}
                    <p className="text-sm text-muted-foreground">
                      {linked.length ? th.goalProgress(finished, linked.length) : th.noLinkedTasks}
                    </p>
                  </li>
                );
              })}
            </ul>
          ) : goals.length ? (
            <Empty text="ไม่พบเป้าหมายที่ค้นหา" action="ล้างการค้นหา" onClick={() => setGoalQuery('')} />
          ) : (
            <Empty text={th.noGoals} action={th.newGoal} onClick={newGoal} disabled={blocked} />
          )}
        </Card>
      </div>
    </div>
  );
}

function formatDate(date: string) {
  return dateFormat.format(new Date(`${date}T00:00:00Z`));
}
