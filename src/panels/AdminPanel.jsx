import { useState, useEffect } from 'react';
import { collection, addDoc, getDocs, deleteDoc, doc, updateDoc, setDoc, getDoc } from 'firebase/firestore';
import { db } from '../firebase';
import BackLink from '../components/BackLink.jsx';
import Message from '../components/Message.jsx';
import {
  Button,
  Input,
  Select,
  Card,
  Tabs,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
} from '../components/ui/index.js';

const TAB_LIST = [
  { value: 'guruhlar', label: 'Guruhlar' },
  { value: 'davomat', label: 'Davomat' },
  { value: 'oquvchilar', label: "O'quvchilar" },
  { value: 'testlar', label: 'Testlar' },
  { value: 'natijalar', label: 'Natijalar' },
];

// Hafta kunlari (getDay(): 0=Yakshanba, 1=Dushanba, ... 6=Shanba)
const WEEKDAYS = [
  { value: 'dushanba', label: 'Dushanba' },
  { value: 'seshanba', label: 'Seshanba' },
  { value: 'chorshanba', label: 'Chorshanba' },
  { value: 'payshanba', label: 'Payshanba' },
  { value: 'juma', label: 'Juma' },
  { value: 'shanba', label: 'Shanba' },
  { value: 'yakshanba', label: 'Yakshanba' },
];

function getDayKeyFromDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr + 'T12:00:00');
  const order = ['yakshanba', 'dushanba', 'seshanba', 'chorshanba', 'payshanba', 'juma', 'shanba'];
  return order[d.getDay()];
}

function groupDaysToLabels(daysStr) {
  if (!daysStr) return '—';
  const keys = daysStr.split(',').map((s) => s.trim()).filter(Boolean);
  return keys.map((k) => WEEKDAYS.find((w) => w.value === k)?.label || k).join(', ') || daysStr;
}

export default function AdminPanel({ onLogout }) {
  const [activeTab, setActiveTab] = useState('guruhlar');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);
  const [savingAttendance, setSavingAttendance] = useState(false);
  const [savingTest, setSavingTest] = useState(false);

  const [groups, setGroups] = useState([]);
  const [students, setStudents] = useState([]);
  const [tests, setTests] = useState([]);
  const [results, setResults] = useState([]);

  const [groupData, setGroupData] = useState({ name: '', days: [], time: '' });
  const [studentData, setStudentData] = useState({ name: '', phone: '', password: '' });
  const [groupAddStudent, setGroupAddStudent] = useState({});
  const [editingGroupId, setEditingGroupId] = useState(null);
  const [editingStudentId, setEditingStudentId] = useState(null);

  const today = new Date().toISOString().split('T')[0];
  const [attendanceDate, setAttendanceDate] = useState(today);
  const [attendanceGroupId, setAttendanceGroupId] = useState('');
  const [attendanceData, setAttendanceData] = useState({});

  const [testForm, setTestForm] = useState({ name: '', password: '', count: '' });
  const [testAnswers, setTestAnswers] = useState({});
  const [resultsTestId, setResultsTestId] = useState('');

  const fetchData = async () => {
    setError(null);
    try {
      const [groupSnap, studentSnap, testSnap, resultSnap] = await Promise.all([
        getDocs(collection(db, 'groups')),
        getDocs(collection(db, 'students')),
        getDocs(collection(db, 'tests')),
        getDocs(collection(db, 'results')),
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
    } catch (err) {
      setError(err.message || "Ma'lumotlarni yuklashda xatolik");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSubmitGroup = async (e) => {
    e.preventDefault();
    const name = groupData.name?.trim();
    const daysArr = Array.isArray(groupData.days) ? groupData.days : [];
    const days = daysArr.length ? daysArr.join(',') : '';
    const time = groupData.time?.trim();
    if (!name || !days || !time) {
      setError("Hamma joylarni to'ldiring va kamida bitta kunni tanlang!");
      return;
    }
    setError(null);
    setSuccessMsg(null);
    try {
      if (editingGroupId) {
        await updateDoc(doc(db, 'groups', editingGroupId), { name, days, time });
        setSuccessMsg('Guruh yangilandi.');
        setEditingGroupId(null);
      } else {
        await addDoc(collection(db, 'groups'), { name, days, time });
        setSuccessMsg('Guruh qo\'shildi.');
      }
      setGroupData({ name: '', days: [], time: '' });
      fetchData();
    } catch (err) {
      setError(err.message || 'Saqlashda xatolik.');
    }
  };

  const handleEditGroup = (group) => {
    const daysArr = (group.days || '').split(',').map((s) => s.trim()).filter((k) => WEEKDAYS.some((w) => w.value === k));
    setGroupData({ name: group.name, days: daysArr, time: group.time });
    setEditingGroupId(group.id);
  };

  const handleDeleteGroup = async (id) => {
    if (!window.confirm("Guruhni o'chiramizmi? Bunga ulangan o'quvchilar guruhsiz qolishi mumkin!")) return;
    setError(null);
    try {
      await deleteDoc(doc(db, 'groups', id));
      setEditingGroupId(null);
      setGroupData({ name: '', days: [], time: '' });
      fetchData();
    } catch (err) {
      setError(err.message || "O'chirishda xatolik.");
    }
  };

  const toggleGroupDay = (dayValue) => {
    setGroupData((prev) => {
      const arr = Array.isArray(prev.days) ? [...prev.days] : [];
      const idx = arr.indexOf(dayValue);
      if (idx >= 0) arr.splice(idx, 1);
      else arr.push(dayValue);
      return { ...prev, days: arr };
    });
  };

  const handleSubmitStudent = async (e) => {
    e.preventDefault();
    const name = studentData.name?.trim();
    const phone = studentData.phone?.trim();
    const password = studentData.password?.trim();
    if (!name || !phone || !password) {
      setError("Ism, telefon va parolni to'ldiring!");
      return;
    }
    setError(null);
    setSuccessMsg(null);
    try {
      if (editingStudentId) {
        const existing = students.find((s) => s.id === editingStudentId);
        const groupIds = existing?.groupIds ?? [];
        await updateDoc(doc(db, 'students', editingStudentId), { name, phone, password, groupIds });
        setSuccessMsg("O'quvchi yangilandi.");
        setEditingStudentId(null);
      } else {
        await addDoc(collection(db, 'students'), { name, phone, password, groupIds: [] });
        setSuccessMsg("O'quvchi qo'shildi.");
      }
      setStudentData({ name: '', phone: '', password: '' });
      fetchData();
    } catch (err) {
      setError(err.message || 'Saqlashda xatolik.');
    }
  };

  const handleEditStudent = (student) => {
    setStudentData({ name: student.name, phone: student.phone, password: student.password });
    setEditingStudentId(student.id);
  };

  const handleDeleteStudent = async (id) => {
    if (!window.confirm("O'quvchini o'chiramizmi?")) return;
    setError(null);
    try {
      await deleteDoc(doc(db, 'students', id));
      setEditingStudentId(null);
      setStudentData({ name: '', phone: '', password: '' });
      fetchData();
    } catch (err) {
      setError(err.message || "O'chirishda xatolik.");
    }
  };

  const getStudentsInGroup = (groupId) => students.filter((s) => (s.groupIds || []).includes(groupId));
  const getStudentsNotInGroup = (groupId) => students.filter((s) => !(s.groupIds || []).includes(groupId));

  const addStudentToGroup = async (studentId, groupId) => {
    if (!studentId) return;
    const student = students.find((s) => s.id === studentId);
    if (!student || (student.groupIds || []).includes(groupId)) return;
    setError(null);
    try {
      const groupIds = [...(student.groupIds || []), groupId];
      await updateDoc(doc(db, 'students', studentId), { groupIds });
      setGroupAddStudent((prev) => ({ ...prev, [groupId]: '' }));
      setSuccessMsg("O'quvchi guruhga qo'shildi.");
      fetchData();
    } catch (err) {
      setError(err.message || "Qo'shishda xatolik.");
    }
  };

  const removeStudentFromGroup = async (studentId, groupId) => {
    const student = students.find((s) => s.id === studentId);
    if (!student) return;
    setError(null);
    try {
      const groupIds = (student.groupIds || []).filter((id) => id !== groupId);
      await updateDoc(doc(db, 'students', studentId), { groupIds });
      setSuccessMsg("O'quvchi guruhdan olib tashlandi.");
      fetchData();
    } catch (err) {
      setError(err.message || "Olib tashlashda xatolik.");
    }
  };

  const attendanceDayKey = getDayKeyFromDate(attendanceDate);
  const groupsOnSelectedDay = groups.filter((g) => {
    const days = (g.days || '').split(',').map((s) => s.trim());
    return days.includes(attendanceDayKey);
  });

  useEffect(() => {
    if (attendanceGroupId && !groupsOnSelectedDay.some((g) => g.id === attendanceGroupId)) {
      setAttendanceGroupId('');
    }
  }, [attendanceDate, attendanceGroupId, groupsOnSelectedDay]);

  useEffect(() => {
    const fetchAttendance = async () => {
      if (!attendanceGroupId || !attendanceDate) {
        setAttendanceData({});
        return;
      }
      const docRef = doc(db, 'attendance', `${attendanceGroupId}_${attendanceDate}`);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        setAttendanceData(docSnap.data().records || {});
      } else {
        setAttendanceData({});
      }
    };
    fetchAttendance();
  }, [attendanceGroupId, attendanceDate]);

  const handleAttendanceChange = (studentId, status) => {
    setAttendanceData((prev) => ({ ...prev, [studentId]: status }));
  };

  const handleSaveAttendance = async () => {
    if (!attendanceGroupId || !attendanceDate) {
      setError('Guruh va sanani tanlang!');
      return;
    }
    setError(null);
    setSuccessMsg(null);
    setSavingAttendance(true);
    try {
      const docRef = doc(db, 'attendance', `${attendanceGroupId}_${attendanceDate}`);
      await setDoc(docRef, { groupId: attendanceGroupId, date: attendanceDate, records: attendanceData });
      setSuccessMsg('Davomat saqlandi.');
    } catch (err) {
      setError(err.message || 'Davomatni saqlashda xatolik.');
    } finally {
      setSavingAttendance(false);
    }
  };

  const currentGroupStudents = students.filter((s) => (s.groupIds || []).includes(attendanceGroupId));

  const handleAnswerInput = (index, value) => {
    setTestAnswers((prev) => ({ ...prev, [index]: value.toLowerCase() }));
  };

  const handleSaveTest = async (e) => {
    e.preventDefault();
    const name = testForm.name?.trim();
    const password = testForm.password?.trim();
    const count = parseInt(testForm.count, 10);
    if (!name || !password || isNaN(count) || count <= 0) {
      setError('Test nomi, maxfiy parol va savollar sonini to\'g\'ri kiriting!');
      return;
    }
    if (Object.keys(testAnswers).length < count) {
      setError('Barcha test javoblarini kiritib chiqing!');
      return;
    }
    setError(null);
    setSuccessMsg(null);
    setSavingTest(true);
    try {
      await addDoc(collection(db, 'tests'), {
        name,
        password,
        count,
        answers: testAnswers,
        createdAt: new Date().toISOString(),
      });
      setTestForm({ name: '', password: '', count: '' });
      setTestAnswers({});
      setSuccessMsg('Test saqlandi.');
      fetchData();
    } catch (err) {
      setError(err.message || 'Testni saqlashda xatolik.');
    } finally {
      setSavingTest(false);
    }
  };

  const handleDeleteTest = async (id) => {
    if (!window.confirm("Testni butunlay o'chirib tashlaymizmi?")) return;
    setError(null);
    try {
      await deleteDoc(doc(db, 'tests', id));
      fetchData();
    } catch (err) {
      setError(err.message || "O'chirishda xatolik.");
    }
  };

  const filteredResults = resultsTestId
    ? results.filter((r) => r.testId === resultsTestId).sort((a, b) => b.score - a.score)
    : [];

  return (
    <div className="card-panel card-panel-wide mt-4 sm:mt-6">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <BackLink />
        {onLogout && (
          <Button variant="ghost" size="sm" className="text-red-600 hover:bg-red-50 hover:text-red-700" onClick={onLogout}>
            Chiqish
          </Button>
        )}
      </div>
      <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-800 mb-2">Admin Panel</h2>
      <p className="text-slate-500 text-sm mb-6">Guruhlar, davomat, o'quvchilar va testlarni boshqarish</p>

      {loading && (
        <div className="mb-6 p-4 bg-indigo-50 text-indigo-700 rounded-xl font-medium flex items-center gap-2">
          <span className="inline-block w-5 h-5 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
          Yuklanmoqda…
        </div>
      )}
      {error && (
        <div className="mb-6">
          <Message type="error" onClose={() => setError(null)}>{error}</Message>
        </div>
      )}
      {successMsg && (
        <div className="mb-6">
          <Message type="success" onClose={() => setSuccessMsg(null)}>{successMsg}</Message>
        </div>
      )}

      <Tabs tabs={TAB_LIST} activeTab={activeTab} onChange={setActiveTab} />

      {activeTab === 'guruhlar' && (
        <div className="animate-fade-in">
          <Card title={editingGroupId ? 'Guruhni tahrirlash' : "Yangi guruh qo'shish"}>
            <form onSubmit={handleSubmitGroup} className="flex flex-col sm:flex-row flex-wrap gap-4">
              <Input
                placeholder="Nomi (Masalan: Matematika)"
                value={groupData.name}
                onChange={(e) => setGroupData({ ...groupData, name: e.target.value })}
                aria-label="Guruh nomi"
                containerClassName="flex-1 min-w-[140px]"
              />
              <div className="flex-1 min-w-[200px]" aria-label="Dars kunlari">
                <span className="block text-sm font-medium text-slate-700 mb-2">Dars kunlari</span>
                <div className="flex flex-wrap gap-3">
                  {WEEKDAYS.map((w) => (
                    <label key={w.value} className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Array.isArray(groupData.days) && groupData.days.includes(w.value)}
                        onChange={() => toggleGroupDay(w.value)}
                        className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                      />
                      <span className="text-sm text-slate-700">{w.label}</span>
                    </label>
                  ))}
                </div>
              </div>
              <Input
                type="time"
                value={groupData.time}
                onChange={(e) => setGroupData({ ...groupData, time: e.target.value })}
                aria-label="Vaqt"
                containerClassName="w-full sm:w-auto"
              />
              <div className="flex gap-2 w-full sm:w-auto">
                {editingGroupId && (
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => {
                      setEditingGroupId(null);
                      setGroupData({ name: '', days: [], time: '' });
                    }}
                  >
                    Bekor qilish
                  </Button>
                )}
                <Button type="submit">{editingGroupId ? 'Yangilash' : "Qo'shish"}</Button>
              </div>
            </form>
          </Card>

          <h3 className="text-lg font-bold text-slate-800 mt-8 mb-4">Guruhlar ro'yxati</h3>
          {groups.length === 0 ? (
            <Card>
              <p className="text-slate-500 text-center py-4">Hozircha guruhlar yo'q. Yuqoridan yangi guruh qo'shing.</p>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {groups.map((group) => {
              const inGroup = getStudentsInGroup(group.id);
              const notInGroup = getStudentsNotInGroup(group.id);
              return (
                <Card key={group.id} padding>
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                      <h4 className="font-bold text-lg text-indigo-800">{group.name}</h4>
                      <p className="text-slate-600 text-sm">📅 {groupDaysToLabels(group.days)} | ⏰ {group.time}</p>
                    </div>
                    <div className="flex gap-2">
                      <Button variant="ghost" size="sm" onClick={() => handleEditGroup(group)}>
                        Tahrirlash
                      </Button>
                      <Button variant="ghost" size="sm" className="text-red-600 hover:bg-red-50 hover:text-red-700" onClick={() => handleDeleteGroup(group.id)}>
                        O'chirish
                      </Button>
                    </div>
                  </div>
                  <div className="mt-4 pt-4 border-t border-slate-100">
                    <h5 className="text-sm font-bold text-slate-700 mb-2">O'quvchilar ({inGroup.length})</h5>
                    {inGroup.length > 0 && (
                      <ul className="space-y-1 mb-3">
                        {inGroup.map((s) => (
                          <li key={s.id} className="flex items-center justify-between gap-2 py-1">
                            <span className="text-slate-700">{s.name}</span>
                            <Button variant="ghost" size="sm" className="text-red-600 hover:bg-red-50 text-xs" onClick={() => removeStudentFromGroup(s.id, group.id)}>
                              Guruhdan olib tashlash
                            </Button>
                          </li>
                        ))}
                      </ul>
                    )}
                    {notInGroup.length > 0 ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <Select
                          value={groupAddStudent[group.id] || ''}
                          onChange={(e) => setGroupAddStudent((prev) => ({ ...prev, [group.id]: e.target.value }))}
                          options={[{ value: '', label: "O'quvchini tanlang" }, ...notInGroup.map((s) => ({ value: s.id, label: s.name }))]}
                          containerClassName="min-w-[160px] mb-0"
                        />
                        <Button size="sm" onClick={() => addStudentToGroup(groupAddStudent[group.id], group.id)} disabled={!groupAddStudent[group.id]}>
                          Guruhga qo'shish
                        </Button>
                      </div>
                    ) : (
                      <p className="text-slate-500 text-sm">Barcha o'quvchilar allaqachon bu guruhda.</p>
                    )}
                  </div>
                </Card>
              );
            })}
            </div>
          )}
        </div>
      )}

      {activeTab === 'davomat' && (
        <div className="animate-fade-in">
          <Card title="Davomat Qilish">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
              <Select
                label="Guruhni tanlang"
                value={attendanceGroupId}
                onChange={(e) => setAttendanceGroupId(e.target.value)}
                options={[
                  { value: '', label: '— Guruhni tanlang —' },
                  ...groupsOnSelectedDay.map((g) => ({ value: g.id, label: `${g.name} (${g.time})` })),
                ]}
                placeholder={groupsOnSelectedDay.length === 0 ? 'Bu kunda dars yo\'q' : undefined}
              />
              <Input
                type="date"
                label="Sanani tanlang"
                max={today}
                value={attendanceDate}
                onChange={(e) => setAttendanceDate(e.target.value)}
              />
            </div>
          </Card>

          {attendanceGroupId && currentGroupStudents.length === 0 && (
            <Card>
              <p className="text-slate-500 text-center py-6">Bu guruhda o'quvchilar yo'q. Avval o'quvchilar qo'shing.</p>
            </Card>
          )}
          {attendanceGroupId && currentGroupStudents.length > 0 && (
            <Card padding={false}>
              <Table>
                <TableHead columns={[{ key: 'name', label: "O'quvchi" }, { key: 'status', label: 'Holat' }]} />
                <TableBody>
                  {currentGroupStudents.map((student) => (
                    <TableRow key={student.id}>
                      <TableCell>{student.name}</TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-2">
                          <Button
                            size="sm"
                            variant={attendanceData[student.id] === 'keldi' ? 'success' : 'secondary'}
                            onClick={() => handleAttendanceChange(student.id, 'keldi')}
                          >
                            Keldi
                          </Button>
                          <Button
                            size="sm"
                            variant={attendanceData[student.id] === 'kelmadi' ? 'danger' : 'secondary'}
                            onClick={() => handleAttendanceChange(student.id, 'kelmadi')}
                          >
                            Kelmadi
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <div className="p-4 border-t border-slate-100">
                <Button onClick={handleSaveAttendance} disabled={savingAttendance} loading={savingAttendance}>
                  Saqlash
                </Button>
              </div>
            </Card>
          )}
        </div>
      )}

      {activeTab === 'oquvchilar' && (
        <div className="animate-fade-in">
          <Card title={editingStudentId ? "O'quvchini tahrirlash" : "Yangi o'quvchi qo'shish"}>
            <form onSubmit={handleSubmitStudent} className="flex flex-col gap-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Input
                  placeholder="F.I.SH."
                  value={studentData.name}
                  onChange={(e) => setStudentData({ ...studentData, name: e.target.value })}
                  aria-label="O'quvchi ismi"
                />
                <Input
                  placeholder="Telefon"
                  value={studentData.phone}
                  onChange={(e) => setStudentData({ ...studentData, phone: e.target.value })}
                  aria-label="Telefon"
                />
                <Input
                  placeholder="Parol"
                  value={studentData.password}
                  onChange={(e) => setStudentData({ ...studentData, password: e.target.value })}
                  aria-label="Parol"
                />
              </div>
              <div className="flex gap-2">
                {editingStudentId && (
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => {
                      setEditingStudentId(null);
                      setStudentData({ name: '', phone: '', password: '' });
                    }}
                  >
                    Bekor qilish
                  </Button>
                )}
                <Button type="submit">{editingStudentId ? 'Yangilash' : "Qo'shish"}</Button>
              </div>
            </form>
          </Card>

          <h3 className="text-lg font-bold text-slate-800 mt-8 mb-4">O'quvchilar ro'yxati</h3>
          {students.length === 0 ? (
            <Card>
              <p className="text-slate-500 text-center py-6">Hozircha o'quvchilar yo'q. Yuqoridan yangi o'quvchi qo'shing.</p>
            </Card>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-slate-200">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200">
                    <th className="p-4 text-sm font-bold text-slate-700">Ismi</th>
                    <th className="p-4 text-sm font-bold text-slate-700">Telefon</th>
                    <th className="p-4 text-sm font-bold text-slate-700 hidden md:table-cell">Parol</th>
                    <th className="p-4 text-sm font-bold text-slate-700">Harakat</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((student) => (
                    <tr key={student.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50/80">
                      <TableCell>{student.name}</TableCell>
                      <TableCell>{student.phone}</TableCell>
                      <TableCell className="hidden md:table-cell font-mono text-sm">{student.password}</TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Button variant="ghost" size="sm" onClick={() => handleEditStudent(student)}>Tahrirlash</Button>
                          <Button variant="ghost" size="sm" className="text-red-600 hover:bg-red-50" onClick={() => handleDeleteStudent(student.id)}>O'chirish</Button>
                        </div>
                      </TableCell>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeTab === 'testlar' && (
        <div className="animate-fade-in">
          <Card title="Yangi Test Yaratish">
            <form onSubmit={handleSaveTest} className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Input
                  placeholder="Test nomi"
                  value={testForm.name}
                  onChange={(e) => setTestForm({ ...testForm, name: e.target.value })}
                />
                <Input
                  placeholder="Maxfiy parol (MATH2026)"
                  value={testForm.password}
                  onChange={(e) => setTestForm({ ...testForm, password: e.target.value })}
                />
                <Input
                  type="number"
                  placeholder="Savollar soni"
                  min={1}
                  max={100}
                  value={testForm.count}
                  onChange={(e) => setTestForm({ ...testForm, count: e.target.value })}
                />
              </div>

              {Number(testForm.count) > 0 && (
                <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4">
                  <h4 className="font-bold text-slate-700 mb-4">Javoblarni kiriting (a, b, c, d):</h4>
                  <div className="grid grid-cols-5 sm:grid-cols-10 gap-3">
                    {Array.from({ length: Number(testForm.count) }).map((_, i) => (
                      <div key={i} className="flex flex-col items-center gap-1">
                        <label className="text-sm font-semibold text-slate-500">{i + 1}</label>
                        <input
                          type="text"
                          maxLength={1}
                          value={testAnswers[i + 1] || ''}
                          onChange={(e) => handleAnswerInput(i + 1, e.target.value)}
                          className="w-11 h-11 border-2 border-slate-200 rounded-xl text-center font-bold text-lg focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 uppercase bg-white"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex justify-end">
                <Button type="submit" variant="parent" disabled={savingTest} loading={savingTest}>
                  Testni saqlash
                </Button>
              </div>
            </form>
          </Card>

          <h3 className="text-lg font-bold text-slate-800 mt-8 mb-4">Barcha testlar</h3>
          {tests.length === 0 ? (
            <Card>
              <p className="text-slate-500 text-center py-6">Hozircha testlar yo'q. Yuqoridan yangi test yarating.</p>
            </Card>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {tests.map((test) => (
                <Card key={test.id} padding>
                  <h4 className="font-bold text-lg text-violet-800 mb-2">{test.name}</h4>
                  <p className="text-slate-600 text-sm">Parol: <span className="font-mono text-red-600">{test.password}</span></p>
                  <p className="text-slate-600 text-sm mb-4">Savollar: {test.count} ta</p>
                  <Button variant="danger" size="sm" className="w-full" onClick={() => handleDeleteTest(test.id)}>
                    O'chirish
                  </Button>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'natijalar' && (
        <div className="animate-fade-in">
          <Card title="Test natijalari">
            <Select
              label="Testni tanlang"
              id="results-test"
              value={resultsTestId}
              onChange={(e) => setResultsTestId(e.target.value)}
              options={tests.map((t) => ({ value: t.id, label: t.name }))}
              placeholder="— Testni tanlang —"
              containerClassName="mb-0"
            />
          </Card>

          {resultsTestId && (
            filteredResults.length === 0 ? (
              <Card className="mt-4">
                <p className="text-slate-500 text-center py-6">Bu test bo'yicha natijalar yo'q.</p>
              </Card>
            ) : (
              <Card padding={false} className="mt-4">
                <Table>
                  <TableHead
                    columns={[
                      { key: 'rank', label: "O'rin" },
                      { key: 'name', label: "O'quvchi" },
                      { key: 'score', label: 'Ball', align: 'center' },
                      { key: 'date', label: 'Sana' },
                    ]}
                  />
                  <TableBody>
                    {filteredResults.map((res, idx) => (
                      <TableRow key={res.id}>
                        <TableCell className="text-slate-500">#{idx + 1}</TableCell>
                        <TableCell className="font-medium">{res.studentName}</TableCell>
                        <TableCell align="center" className="font-bold text-indigo-600">
                          {res.score} / {res.total}
                        </TableCell>
                        <TableCell className="text-slate-500 text-sm">{res.date ? new Date(res.date).toLocaleDateString('uz') : '—'}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Card>
            )
          )}
          {!resultsTestId && (
            <Card className="mt-4">
              <p className="text-slate-500 text-center py-8">Natijani ko'rish uchun testni tanlang.</p>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
