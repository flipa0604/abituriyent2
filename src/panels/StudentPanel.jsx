import { useState, useEffect } from 'react';
import { collection, getDocs, addDoc } from 'firebase/firestore';
import { db } from '../firebase';
import BackLink from '../components/BackLink.jsx';
import { Button, Input, Card, Alert } from '../components/ui/index.js';

export default function StudentPanel() {
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [loggedInStudent, setLoggedInStudent] = useState(null);

  const [testPassword, setTestPassword] = useState('');
  const [activeTest, setActiveTest] = useState(null);

  const [studentAnswers, setStudentAnswers] = useState({});
  const [testResult, setTestResult] = useState(null);

  const [students, setStudents] = useState([]);
  const [tests, setTests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [submitError, setSubmitError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      setError(null);
      try {
        const [studentSnap, testSnap] = await Promise.all([
          getDocs(collection(db, 'students')),
          getDocs(collection(db, 'tests')),
        ]);
        setStudents(studentSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
        setTests(testSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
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
    setSubmitError(null);
    const p = phone?.trim();
    const pw = password?.trim();
    if (!p || !pw) {
      setSubmitError('Telefon va parolni kiriting.');
      return;
    }
    const student = students.find((s) => s.phone === p && s.password === pw);
    if (student) {
      setLoggedInStudent(student);
    } else {
      setSubmitError('Telefon raqam yoki parol xato.');
    }
  };

  const handleStartTest = (e) => {
    e.preventDefault();
    setSubmitError(null);
    const pw = testPassword?.trim();
    if (!pw) {
      setSubmitError('Test parolini kiriting.');
      return;
    }
    const test = tests.find((t) => t.password === pw);
    if (test) {
      setActiveTest(test);
      setStudentAnswers({});
      setTestResult(null);
    } else {
      setSubmitError("Test paroli xato yoki bunday test yo'q.");
    }
  };

  const handleAnswerInput = (index, value) => {
    setStudentAnswers((prev) => ({ ...prev, [index]: value.toLowerCase() }));
  };

  const handleSubmitTest = async () => {
    if (!window.confirm("Testni topshirishni xohlaysizmi? Keyin o'zgartirib bo'lmaydi.")) return;
    setSubmitError(null);
    setSubmitting(true);
    let correctCount = 0;
    const mistakes = [];
    for (let i = 1; i <= activeTest.count; i++) {
      const studentAns = studentAnswers[i] || '-';
      const correctAns = activeTest.answers[i] || '-';
      if (studentAns === correctAns) correctCount++;
      else mistakes.push({ question: i, yourAnswer: studentAns, correctAnswer: correctAns });
    }
    const resultData = {
      studentId: loggedInStudent.id,
      studentName: loggedInStudent.name,
      testId: activeTest.id,
      testName: activeTest.name,
      score: correctCount,
      total: activeTest.count,
      mistakes,
      date: new Date().toISOString(),
    };
    try {
      await addDoc(collection(db, 'results'), resultData);
      setTestResult(resultData);
    } catch (err) {
      setSubmitError(err.message || "Natijani saqlashda xatolik. Qaytadan urinib ko'ring.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = () => {
    setLoggedInStudent(null);
    setActiveTest(null);
    setTestResult(null);
    setSubmitError(null);
    setPhone('');
    setPassword('');
  };

  return (
    <div className="card-panel mt-4 sm:mt-6">
      <BackLink />
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-6 border-b border-slate-200 pb-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-800">O'quvchi Paneli</h2>
          <p className="text-slate-500 text-sm mt-0.5">Test topshirish va natijani ko'rish</p>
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
      {submitError && (
        <div className="mb-6">
          <Alert type="error">{submitError}</Alert>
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
          <form onSubmit={handleLogin} className="flex flex-col gap-4">
            <Input
              type="text"
              placeholder="Telefon raqamingiz"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              aria-label="Telefon raqam"
              autoComplete="tel"
            />
            <Input
              type="password"
              placeholder="Parolingiz"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-label="Parol"
              autoComplete="current-password"
            />
            <Button type="submit" variant="success" size="lg" className="w-full">
              Kirish
            </Button>
          </form>
        </Card>
      ) : (
        <div className="animate-fade-in">
          <p className="text-slate-600 mb-6">
            Xush kelibsiz, <span className="font-bold text-emerald-600">{loggedInStudent.name}</span>!
          </p>

          {!activeTest ? (
            <Card title="Testni boshlash" className="max-w-lg">
              <p className="text-slate-600 text-sm mb-4">Maxfiy parolni kiriting (o'qituvchidan oling):</p>
              <form onSubmit={handleStartTest} className="flex flex-col sm:flex-row gap-3">
                <Input
                  type="text"
                  placeholder="Test paroli..."
                  value={testPassword}
                  onChange={(e) => setTestPassword(e.target.value)}
                  className="uppercase sm:flex-1"
                />
                <Button type="submit" className="w-full sm:w-auto">Boshlash</Button>
              </form>
            </Card>
          ) : (
            <Card padding={false}>
              <div className="p-5 sm:p-6">
                <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-6">
                  <h4 className="text-xl sm:text-2xl font-bold text-violet-800">{activeTest.name}</h4>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setActiveTest(null);
                      setTestResult(null);
                    }}
                  >
                    Orqaga qaytish
                  </Button>
                </div>

                {!testResult ? (
                  <>
                    <p className="text-slate-600 mb-4">
                      Jami savollar: <strong>{activeTest.count}</strong> ta. Javoblarni kiriting (A, B, C, D):
                    </p>
                    <div className="grid grid-cols-5 sm:grid-cols-8 md:grid-cols-10 gap-3 mb-8">
                      {Array.from({ length: Number(activeTest.count) }).map((_, i) => (
                        <div key={i} className="flex flex-col items-center gap-1">
                          <label className="text-xs font-semibold text-slate-500">{i + 1}</label>
                          <input
                            type="text"
                            maxLength={1}
                            value={studentAnswers[i + 1] || ''}
                            onChange={(e) => handleAnswerInput(i + 1, e.target.value)}
                            className="w-11 h-11 sm:w-12 sm:h-12 border-2 border-slate-200 rounded-xl text-center font-bold text-lg focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 uppercase bg-white transition-colors"
                          />
                        </div>
                      ))}
                    </div>
                    <div className="flex justify-end">
                      <Button
                        type="button"
                        variant="success"
                        size="lg"
                        onClick={handleSubmitTest}
                        disabled={submitting}
                        loading={submitting}
                      >
                        Testni yakunlash
                      </Button>
                    </div>
                  </>
                ) : (
                  <div className="animate-fade-in">
                    <div className="text-center py-6 rounded-2xl bg-slate-50 border border-slate-100 mb-6">
                      <h3 className="text-xl font-bold text-slate-800 mb-2">Sizning natijangiz</h3>
                      <div className="text-4xl sm:text-5xl font-black text-indigo-600">
                        {testResult.score} / {testResult.total}
                      </div>
                    </div>

                    {testResult.mistakes.length > 0 ? (
                      <div className="rounded-xl border border-slate-200 bg-white p-4">
                        <h4 className="font-bold text-red-600 mb-3">Xato qilingan savollar:</h4>
                        <ul className="space-y-2">
                          {testResult.mistakes.map((m, idx) => (
                            <li
                              key={idx}
                              className="flex flex-wrap gap-x-4 gap-y-1 p-3 bg-red-50 rounded-lg text-slate-700 text-sm"
                            >
                              <span className="font-bold w-20">{m.question}-savol:</span>
                              <span>
                                Sizniki: <strong className="text-red-600 uppercase">{m.yourAnswer}</strong>
                              </span>
                              <span>
                                To'g'ri: <strong className="text-emerald-600 uppercase">{m.correctAnswer}</strong>
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ) : (
                      <div className="p-4 bg-emerald-50 text-emerald-800 font-semibold rounded-xl border border-emerald-100 text-center">
                        Tabriklaymiz! Barcha savollarga to'g'ri javob berdingiz!
                      </div>
                    )}
                  </div>
                )}
              </div>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
