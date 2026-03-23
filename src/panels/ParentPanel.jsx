import { useState, useEffect } from 'react';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../firebase';
import BackLink from '../components/BackLink.jsx';
import {
  Button,
  Input,
  Select,
  Card,
  Tabs,
  Alert,
  Badge,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
} from '../components/ui/index.js';

const TAB_LIST = [
  { value: 'natijalar', label: "📊 Test Natijalari" },
  { value: 'davomat', label: "📅 Oylik Davomat" },
];

export default function ParentPanel() {
  const [password, setPassword] = useState('');
  const [loggedInStudent, setLoggedInStudent] = useState(null);
  const [activeTab, setActiveTab] = useState('natijalar');

  const [students, setStudents] = useState([]);
  const [groups, setGroups] = useState([]);
  const [tests, setTests] = useState([]);
  const [results, setResults] = useState([]);
  const [attendances, setAttendances] = useState([]);

  const [selectedTestId, setSelectedTestId] = useState('');
  const currentMonth = new Date().toISOString().substring(0, 7);
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [loginError, setLoginError] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      setError(null);
      try {
        const [studentSnap, groupSnap, testSnap, resultSnap, attendanceSnap] = await Promise.all([
          getDocs(collection(db, 'students')),
          getDocs(collection(db, 'groups')),
          getDocs(collection(db, 'tests')),
          getDocs(collection(db, 'results')),
          getDocs(collection(db, 'attendance')),
        ]);
        setGroups(groupSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
        setStudents(
          studentSnap.docs.map((d) => {
            const data = d.data();
            const groupIds = Array.isArray(data.groupIds) ? data.groupIds : data.groupId ? [data.groupId] : [];
            return { id: d.id, ...data, groupIds };
          })
        );
        setTests(testSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
        setResults(resultSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
        setAttendances(attendanceSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
      } catch (err) {
        setError(err.message || "Ma'lumotlarni yuklashda xatolik");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleLogin = (e) => {
    e.preventDefault();
    setLoginError(null);
    const pw = password?.trim();
    if (!pw) {
      setLoginError('Parolni kiriting.');
      return;
    }
    const student = students.find((s) => s.password === pw);
    if (student) {
      setLoggedInStudent(student);
    } else {
      setLoginError("Parol xato yoki bunday o'quvchi topilmadi.");
    }
  };

  const handleLogout = () => {
    setLoggedInStudent(null);
    setPassword('');
    setSelectedTestId('');
    setLoginError(null);
  };

  const monthlyAttendance = attendances
    .filter((a) => (loggedInStudent?.groupIds || []).includes(a.groupId) && a.date?.startsWith(selectedMonth))
    .map((a) => ({
      date: a.date,
      groupId: a.groupId,
      groupName: groups.find((g) => g.id === a.groupId)?.name || '—',
      status: a.records?.[loggedInStudent?.id] || 'Kiritilmagan',
    }))
    .sort((a, b) => a.date.localeCompare(b.date) || (a.groupName || '').localeCompare(b.groupName || ''));

  const missedLessons = monthlyAttendance.filter((a) => a.status === 'kelmadi');
  const missedDates = [...new Set(missedLessons.map((a) => a.date))].sort();
  const totalLessons = monthlyAttendance.length;
  const missedCount = missedLessons.length;

  const filteredResults = selectedTestId
    ? results.filter((r) => r.testId === selectedTestId).sort((a, b) => b.score - a.score)
    : [];

  return (
    <div className="card-panel mt-4 sm:mt-6">
      <BackLink />
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-6 border-b border-slate-200 pb-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-800">Ota-ona Paneli</h2>
          <p className="text-slate-500 text-sm mt-0.5">Farzandingizning natijalari va davomati</p>
        </div>
        {loggedInStudent && (
          <Button variant="ghost" size="sm" className="text-red-600 hover:bg-red-50 hover:text-red-700" onClick={handleLogout}>
            Chiqish
          </Button>
        )}
      </div>

      {error && !loggedInStudent && (
        <div className="mb-6">
          <Alert type="error">{error}</Alert>
        </div>
      )}
      {loading && !loggedInStudent && (
        <div className="mb-6 p-4 bg-slate-100 text-slate-600 rounded-xl font-medium flex items-center gap-2">
          <span className="inline-block w-5 h-5 border-2 border-slate-400 border-t-transparent rounded-full animate-spin" />
          Yuklanmoqda…
        </div>
      )}

      {!loggedInStudent ? (
        <Card title="Tizimga kirish" className="max-w-md mx-auto mt-6">
          <p className="text-slate-500 text-sm mb-4">Farzandingizning parolini kiriting.</p>
          {loginError && (
            <div className="mb-4">
              <Alert type="error">{loginError}</Alert>
            </div>
          )}
          <form onSubmit={handleLogin} className="flex flex-col gap-4">
            <Input
              type="password"
              placeholder="O'quvchi paroli"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-label="O'quvchi paroli"
            />
            <Button type="submit" variant="parent" size="lg" className="w-full">
              Kirish
            </Button>
          </form>
        </Card>
      ) : (
        <div className="animate-fade-in">
          <Card className="mb-6 bg-violet-50 border-violet-100">
            <p className="text-violet-900">
              O'quvchi: <span className="font-bold text-lg">{loggedInStudent.name}</span>
            </p>
          </Card>

          <Tabs tabs={TAB_LIST} activeTab={activeTab} onChange={setActiveTab} />

          {activeTab === 'natijalar' && (
            <div>
              <Card title="Test natijalari">
                <Select
                  label="Testni tanlang"
                  value={selectedTestId}
                  onChange={(e) => setSelectedTestId(e.target.value)}
                  options={tests.map((t) => ({ value: t.id, label: `${t.name} (${t.count} ta savol)` }))}
                  placeholder="— Testni tanlang —"
                  containerClassName="mb-0"
                />
              </Card>

              {selectedTestId && (
                filteredResults.length === 0 ? (
                  <Card className="mt-4">
                    <p className="text-slate-500 text-center py-6">Bu test bo'yicha hozircha natijalar yo'q.</p>
                  </Card>
                ) : (
                  <Card padding={false} className="mt-4">
                    <Table>
                      <TableHead
                        columns={[
                          { key: 'rank', label: "O'rin" },
                          { key: 'name', label: 'F.I.SH.' },
                          { key: 'score', label: 'Natija', align: 'center' },
                        ]}
                      />
                      <TableBody>
                        {filteredResults.map((res, index) => (
                          <TableRow key={res.id} highlight={res.studentId === loggedInStudent.id}>
                            <TableCell className="text-slate-500">#{index + 1}</TableCell>
                            <TableCell className="font-medium text-slate-800">
                              {res.studentName}
                              {res.studentId === loggedInStudent.id && (
                                <span className="ml-2 text-amber-600 text-sm">(Sizning farzandingiz)</span>
                              )}
                            </TableCell>
                            <TableCell align="center" className="font-bold text-indigo-600">
                              {res.score} / {res.total}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </Card>
                )
              )}
              {!selectedTestId && (
                <Card className="mt-4">
                  <p className="text-slate-500 text-center py-8">Test natijalarini ko'rish uchun testni tanlang.</p>
                </Card>
              )}
            </div>
          )}

          {activeTab === 'davomat' && (
            <div>
              <Card title="Oylik davomat">
                <Input
                  type="month"
                  label="Oyni tanlang"
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  containerClassName="mb-0"
                />
              </Card>

              <Card padding={false} className="mt-4">
                <Table>
                  <TableHead
                    columns={[
                      { key: 'date', label: 'Sana' },
                      { key: 'group', label: 'Fan (guruh)' },
                      { key: 'status', label: 'Holat', align: 'center' },
                    ]}
                  />
                  <TableBody>
                    {monthlyAttendance.length > 0 ? (
                      monthlyAttendance.map((att, idx) => (
                        <TableRow key={idx}>
                          <TableCell className="font-medium text-slate-700">{att.date}</TableCell>
                          <TableCell className="text-slate-700">{att.groupName}</TableCell>
                          <TableCell align="center">
                            {att.status === 'keldi' && <Badge variant="success">Darsda qatnashgan</Badge>}
                            {att.status === 'kelmadi' && <Badge variant="danger">Darsga kelmagan</Badge>}
                            {att.status === 'Kiritilmagan' && <Badge variant="neutral">Belgilanmagan</Badge>}
                          </TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={3} className="text-center py-8 text-slate-500">
                          Bu oy uchun davomat ma'lumotlari topilmadi.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </Card>

              <Card title="Qoldirilgan darslar (xulosa)" className="mt-4">
                <p className="text-slate-700 mb-3">
                  <strong>Shu oyda jami {totalLessons} ta dars</strong> bo'ldi.
                  {missedCount > 0 ? (
                    <> Farzandingiz <strong className="text-red-600">{missedCount} tasida</strong> qatnashmagan.</>
                  ) : (
                    <> Farzandingiz barcha darslarda qatnashgan.</>
                  )}
                </p>
                {missedDates.length > 0 && (
                  <>
                    <p className="text-slate-600 text-sm font-medium mb-1">Kelmagan kunlar:</p>
                    <p className="text-slate-700 text-sm">
                      {missedDates
                        .map((d) => {
                          const [y, m, day] = d.split('-');
                          const months = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
                          return `${parseInt(day, 10)}-${months[parseInt(m, 10) - 1]}`;
                        })
                        .join(', ')}
                    </p>
                  </>
                )}
                {totalLessons === 0 && (
                  <p className="text-slate-500 text-sm">Tanlangan oy uchun davomat kiritilmagan.</p>
                )}
              </Card>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
