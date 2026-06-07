"use client";
import React, { useState, useEffect, useMemo } from 'react';
import { AlertCircle, CheckCircle2, UserCog, CalendarDays, RefreshCw, X, Users, UserPlus, Trash2, Save, Calendar, FileSpreadsheet, Download } from 'lucide-react';

// --- ข้อมูลพยาบาลเริ่มต้น ---
const INITIAL_NURSES = [
  { id: 1, name: 'สิรินทิพย์', role: 'Head', team: 0, isMtoF: true, isIncharge: true },
  { id: 2, name: 'จันทร์ปภัส', role: 'Incharge', team: 0, isMtoF: true, isIncharge: true },
  { id: 3, name: 'ศิรินญา', role: 'Incharge', team: 1, isIncharge: true },
  { id: 4, name: 'เจนจิรา', role: 'Incharge', team: 1, isIncharge: true },
  { id: 5, name: 'ปภัสวดี', role: 'Staff', team: 1, isIncharge: false },
  { id: 6, name: 'มินตรา', role: 'Staff', team: 1, isIncharge: false },
  { id: 7, name: 'หัชชพร', role: 'Incharge', team: 2, isIncharge: true },
  { id: 8, name: 'ไอริน', role: 'Incharge', team: 2, isIncharge: true },
  { id: 9, name: 'อสมาพร', role: 'Staff', team: 2, isIncharge: false },
  { id: 10, name: 'ธันยพร', role: 'Staff', team: 2, isIncharge: false },
  { id: 11, name: 'ธัญชนก', role: 'Incharge', team: 3, isIncharge: true },
  { id: 12, name: 'กานต์พนธ์', role: 'Staff', team: 3, isIncharge: false },
  { id: 13, name: 'อารยา', role: 'Staff', team: 3, isIncharge: false },
  { id: 14, name: 'ปรายฟ้า', role: 'Staff', team: 3, isIncharge: false },
  { id: 15, name: 'จีรนันท์', role: 'Staff', team: 3, isIncharge: false },
];

// --- ประเภทเวรและคุณสมบัติ ---
const SHIFTS = {
  '': { label: '', bg: 'bg-white', text: 'text-gray-900', dayVal: 0, otVal: 0 },
  'X': { label: 'X', bg: 'bg-gray-100', text: 'text-gray-500', dayVal: 0, otVal: 0, isOff: true },
  'VAC': { label: 'VAC', bg: 'bg-blue-100', text: 'text-blue-600', dayVal: 0, otVal: 0, isOff: true },
  'ช': { label: 'ช', bg: 'bg-green-100', text: 'text-green-800', dayVal: 1, otVal: 0 },
  'บ': { label: 'บ', bg: 'bg-orange-100', text: 'text-orange-800', dayVal: 1, otVal: 0 },
  'ด': { label: 'ด', bg: 'bg-indigo-100', text: 'text-indigo-800', dayVal: 1, otVal: 0, isNight: true },
  'D': { label: 'D', bg: 'bg-yellow-200', text: 'text-yellow-900', dayVal: 1, otVal: 0.5 },
  'N': { label: 'N', bg: 'bg-purple-200', text: 'text-purple-900', dayVal: 1, otVal: 0.5, isNight: true },
  'ชบ': { label: 'ชบ', bg: 'bg-pink-100', text: 'text-pink-800', dayVal: 1, otVal: 1 },
  'บด': { label: 'บด', bg: 'bg-red-100', text: 'text-red-800', dayVal: 1, otVal: 1, isNight: true },
  'ชด': { label: 'ชด', bg: 'bg-teal-100', text: 'text-teal-800', dayVal: 1, otVal: 1, isNight: true },
};

const SHIFT_KEYS = Object.keys(SHIFTS).filter(k => k !== '');
const REQUIRED_DAYS = 15;

// Label สำหรับตารางสรุปยอดเวรด้านล่างสุด
const SUMMARY_LABELS = [
  { key: 'D', label: 'Day (D)' },
  { key: 'N', label: 'Night (N)' },
  { key: 'ช', label: 'เช้า (ช)' },
  { key: 'บ', label: 'บ่าย (บ)' },
  { key: 'ด', label: 'ดึก (ด)' },
  { key: 'X', label: 'หยุด (X/VAC)' },
];

export default function NurseScheduleApp() {
  const [activeTab, setActiveTab] = useState('schedule'); 
  const [nurses, setNurses] = useState(INITIAL_NURSES);
  
  // --- ระบบเลือกเดือน (Month Selection) ---
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const today = new Date();
    return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`; // รูปแบบ YYYY-MM
  });

  // คำนวณจำนวนวันในเดือนที่เลือก (เช่น 28, 29, 30, 31)
  const daysInMonth = useMemo(() => {
    const [year, month] = selectedMonth.split('-');
    return new Date(year, month, 0).getDate();
  }, [selectedMonth]);

  // --- จัดเก็บข้อมูลเวรแยกตามเดือน ---
  // รูปแบบ: { '2026-06': { 1: ['','',...], 2: ['','',...] }, '2026-07': {...} }
  const [schedulesByMonth, setSchedulesByMonth] = useState({});
  const schedule = schedulesByMonth[selectedMonth] || {};

  const [selectedCell, setSelectedCell] = useState(null);
  const [confirmModal, setConfirmModal] = useState({ isOpen: false, text: '', action: null });
  
  const [newNurse, setNewNurse] = useState({
    name: '', role: 'Staff', team: 1, isMtoF: false, isIncharge: false
  });
  
  // สร้างตารางเปล่าให้พยาบาลทุกคนในเดือนที่เลือก หากยังไม่มีข้อมูล
  useEffect(() => {
    setSchedulesByMonth(prev => {
      const currentSched = prev[selectedMonth] ? { ...prev[selectedMonth] } : {};
      let hasChanges = false;
      nurses.forEach(n => {
        if (!currentSched[n.id] || currentSched[n.id].length !== daysInMonth) {
           const oldArr = currentSched[n.id] || [];
           currentSched[n.id] = Array.from({length: daysInMonth}).map((_, i) => oldArr[i] || '');
           hasChanges = true;
        }
      });
      if (hasChanges) {
        return { ...prev, [selectedMonth]: currentSched };
      }
      return prev;
    });
  }, [selectedMonth, nurses, daysInMonth]);

  // Wrapper สำหรับอัปเดตตารางของเดือนปัจจุบัน
  const updateCurrentSchedule = (updater) => {
    setSchedulesByMonth(prev => {
      const currentSched = prev[selectedMonth] || {};
      const newSched = typeof updater === 'function' ? updater(currentSched) : updater;
      return { ...prev, [selectedMonth]: newSched };
    });
  };

  // --- ฟังก์ชันจัดการพนักงาน ---
  const handleAddNurse = (e) => {
    e.preventDefault();
    if (!newNurse.name.trim()) return;
    const id = Date.now(); 
    const addedNurse = { ...newNurse, id, team: Number(newNurse.team) };
    setNurses(prev => [...prev, addedNurse]);
    setNewNurse({ name: '', role: 'Staff', team: 1, isMtoF: false, isIncharge: false });
  };

  const handleDeleteNurse = (id) => {
    setConfirmModal({
      isOpen: true,
      text: 'คุณแน่ใจหรือไม่ว่าต้องการลบพยาบาลท่านนี้ออกจากระบบ?',
      action: () => {
        setNurses(prevNurses => prevNurses.filter(n => n.id !== id));
        // ลบข้อมูลเวรออกจากทุกเดือน
        setSchedulesByMonth(prev => {
          const next = { ...prev };
          Object.keys(next).forEach(monthKey => {
            next[monthKey] = { ...next[monthKey] };
            delete next[monthKey][id];
          });
          return next;
        });
        setConfirmModal({ isOpen: false, text: '', action: null });
      }
    });
  };

  // --- ฟังก์ชันจัดการตารางเวร ---
  const applyAutoPattern = () => {
    setConfirmModal({
      isOpen: true,
      text: `การจัด Pattern อัตโนมัติจะทับข้อมูลเวรของเดือน ${selectedMonth} ต้องการดำเนินการต่อหรือไม่?`,
      action: () => {
        updateCurrentSchedule(prevSchedule => {
          const newSchedule = { ...prevSchedule };
          const pattern = ['D', 'D', 'N', 'N', 'X', 'X'];
          const [year, monthStr] = selectedMonth.split('-');
          const monthIndex = parseInt(monthStr, 10) - 1;

          nurses.forEach(nurse => {
            const nurseSched = Array(daysInMonth).fill('');

            for (let day = 0; day < daysInMonth; day++) {
              // คำนวณหาวันในสัปดาห์ที่แท้จริง (0 = อาทิตย์, 6 = เสาร์)
              const dateObj = new Date(year, monthIndex, day + 1);
              const dayOfWeek = dateObj.getDay(); 
              const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

              if (nurse.isMtoF) {
                nurseSched[day] = isWeekend ? 'X' : 'ช';
              } else {
                let offset = 0;
                if (nurse.team === 2) offset = 2; 
                if (nurse.team === 3) offset = 4; 

                const patternIndex = (day + offset) % pattern.length;
                nurseSched[day] = pattern[patternIndex];
              }
            }
            newSchedule[nurse.id] = nurseSched;
          });
          return newSchedule;
        });
        setConfirmModal({ isOpen: false, text: '', action: null });
      }
    });
  };

  const handleShiftSelect = (shiftKey) => {
    if (!selectedCell) return;
    const { nId, dayIdx } = selectedCell;
    
    updateCurrentSchedule(prevSchedule => {
      const newSchedule = { ...prevSchedule };
      newSchedule[nId] = [...(newSchedule[nId] || Array(daysInMonth).fill(''))];
      newSchedule[nId][dayIdx] = shiftKey;
      return newSchedule;
    });
    setSelectedCell(null);
  };

  // --- ระบบตรวจสอบเงื่อนไข ---
  const violations = useMemo(() => {
    const vSet = new Set();
    nurses.forEach(nurse => {
      const nurseSched = schedule[nurse.id] || [];
      let consecutiveDays = 0;

      for (let day = 0; day < daysInMonth; day++) {
        const shift = nurseSched[day];
        const prevShift = day > 0 ? nurseSched[day - 1] : '';

        if (shift && !SHIFTS[shift]?.isOff) {
          consecutiveDays++;
          if (consecutiveDays > 5) vSet.add(`${nurse.id}-${day}-consecutive`);
        } else {
          consecutiveDays = 0;
        }

        if (prevShift && SHIFTS[prevShift]?.isNight) {
          if (shift === 'ช' || shift === 'D' || shift === 'ชบ' || shift === 'ชด') {
            vSet.add(`${nurse.id}-${day}-rest`);
          }
        }
      }
    });
    return vSet;
  }, [schedule, nurses, daysInMonth]);

  const getSummary = (nId) => {
    const sched = schedule[nId] || [];
    let baseDays = 0;
    let baseOt = 0;

    sched.forEach(s => {
      if (s && SHIFTS[s]) {
        baseDays += SHIFTS[s].dayVal;
        baseOt += SHIFTS[s].otVal;
      }
    });

    let finalDays = baseDays;
    let finalOt = baseOt;

    if (baseDays > REQUIRED_DAYS) {
      finalDays = REQUIRED_DAYS;
      finalOt += (baseDays - REQUIRED_DAYS);
    }

    return { finalDays, finalOt };
  };

  const dailyInchargeCheck = useMemo(() => {
    const checks = Array(daysInMonth).fill(false);
    for (let d = 0; d < daysInMonth; d++) {
      let hasIncharge = false;
      nurses.forEach(n => {
        if (n.isIncharge && schedule[n.id] && !SHIFTS[schedule[n.id][d]]?.isOff && schedule[n.id][d] !== '') {
          hasIncharge = true;
        }
      });
      checks[d] = hasIncharge;
    }
    return checks;
  }, [schedule, nurses, daysInMonth]);

  // --- ฟังก์ชันส่งออกไฟล์ Excel (CSV) ---
  const exportToCSV = () => {
    let csvContent = "\uFEFF"; // ใส่ BOM (Byte Order Mark) เพื่อให้อ่านภาษาไทยใน Excel ได้ไม่เพี้ยน
    
    // 1. สร้าง Header (หัวตาราง)
    let headers = ["รายชื่อพยาบาล", "บทบาท"];
    for(let i = 1; i <= daysInMonth; i++) headers.push(i.toString());
    headers.push("วันทำการ", "OT");
    csvContent += headers.join(",") + "\n";

    // 2. สร้างข้อมูลพยาบาลแต่ละคน
    nurses.forEach(nurse => {
      const summary = getSummary(nurse.id);
      let row = [nurse.name, nurse.role];
      for(let i = 0; i < daysInMonth; i++) {
        row.push(schedule[nurse.id]?.[i] || "");
      }
      row.push(summary.finalDays, summary.finalOt);
      csvContent += row.join(",") + "\n";
    });

    // 3. สร้างข้อมูลสรุปยอด Label State ด้านล่างสุดของตาราง
    csvContent += "\n"; // เว้น 1 บรรทัด
    SUMMARY_LABELS.forEach(lbl => {
      let row = [`รวม ${lbl.label}`, ""];
      for (let dIdx = 0; dIdx < daysInMonth; dIdx++) {
        let count = 0;
        nurses.forEach(n => {
          const shift = schedule[n.id]?.[dIdx];
          if (!shift) return;
          if (shift === lbl.key || (lbl.key === 'X' && shift === 'VAC')) count++;
          else if (lbl.key === 'ช' && (shift === 'ชบ' || shift === 'ชด')) count++;
          else if (lbl.key === 'บ' && (shift === 'ชบ' || shift === 'บด')) count++;
          else if (lbl.key === 'ด' && (shift === 'ชด' || shift === 'บด')) count++;
        });
        row.push(count > 0 ? count : "");
      }
      csvContent += row.join(",") + "\n";
    });

    // 4. สร้างไฟล์แล้วสั่งดาวน์โหลด
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `ตารางเวร_${selectedMonth}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // ==========================================
  // RENDER: หน้าส่งออกข้อมูล (Export View)
  // ==========================================
  const renderExport = () => (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden mt-4 p-8 flex flex-col items-center justify-center min-h-[400px]">
      <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mb-6">
        <FileSpreadsheet size={32} />
      </div>
      <h2 className="text-2xl font-bold text-gray-800 mb-2">ส่งออกข้อมูลเป็น Excel (CSV)</h2>
      <p className="text-gray-500 mb-8 text-center max-w-md">
        คุณสามารถดาวน์โหลดข้อมูลตารางเวรของเดือน <strong>{selectedMonth}</strong> เพื่อนำไปเปิดในโปรแกรม Microsoft Excel หรือโปรแกรม Spreadsheet อื่นๆ ได้
      </p>
      
      <div className="flex items-center gap-4 bg-gray-50 p-4 rounded-lg border border-gray-200 mb-8 w-full max-w-md justify-between">
        <div className="flex flex-col">
          <span className="text-sm font-semibold text-gray-700">เดือนที่ต้องการดาวน์โหลด</span>
          <span className="text-gray-500 text-xs">ระบบดึงข้อมูลจากเดือนที่เลือกในหน้าตารางเวร</span>
        </div>
        <input 
          type="month" 
          value={selectedMonth}
          onChange={(e) => setSelectedMonth(e.target.value)}
          className="p-2 border border-gray-300 rounded-md outline-none focus:ring-2 focus:ring-green-500 bg-white"
        />
      </div>

      <button 
        onClick={exportToCSV}
        className="bg-green-600 hover:bg-green-700 text-white px-8 py-3 rounded-lg flex items-center gap-3 font-semibold transition-colors text-lg shadow-sm"
      >
        <Download size={24} /> ดาวน์โหลดไฟล์ Excel
      </button>
      <p className="text-xs text-gray-400 mt-4">* ไฟล์ที่ได้จะเป็นนามสกุล .csv ซึ่งรองรับภาษาไทย และสามารถเปิดด้วย Excel ได้ทันที</p>
    </div>
  );

  // ==========================================
  // RENDER: หน้าจัดการบุคลากร (Manage Staff View)
  // ==========================================
  const renderManageStaff = () => (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden mt-4 flex flex-col md:flex-row">
      <div className="w-full md:w-1/3 bg-gray-50 p-6 border-r border-gray-200">
        <h2 className="text-lg font-bold mb-4 flex items-center gap-2 text-gray-800">
          <UserPlus size={20} className="text-blue-600"/> เพิ่มพนักงานใหม่
        </h2>
        <form onSubmit={handleAddNurse} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">ชื่อ-นามสกุล</label>
            <input 
              type="text" required
              className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 outline-none"
              placeholder="กรอกชื่อพนักงาน"
              value={newNurse.name}
              onChange={e => setNewNurse({...newNurse, name: e.target.value})}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">ตำแหน่ง</label>
              <select 
                className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 outline-none"
                value={newNurse.role}
                onChange={e => {
                  const role = e.target.value;
                  const isIncharge = role === 'Head' || role === 'Incharge';
                  setNewNurse({...newNurse, role, isIncharge});
                }}
              >
                <option value="Staff">Staff</option>
                <option value="Incharge">Incharge</option>
                <option value="Head">Head</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">ทีม</label>
              <select 
                className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 outline-none"
                value={newNurse.team}
                onChange={e => setNewNurse({...newNurse, team: e.target.value})}
              >
                <option value="0">บริหาร (ไม่สังกัดทีม)</option>
                <option value="1">ทีม 1</option>
                <option value="2">ทีม 2</option>
                <option value="3">ทีม 3</option>
              </select>
            </div>
          </div>
          <div className="pt-2 space-y-2">
            <label className="flex items-center gap-2 cursor-pointer">
              <input 
                type="checkbox" 
                className="w-4 h-4 text-blue-600 rounded"
                checked={newNurse.isIncharge}
                onChange={e => setNewNurse({...newNurse, isIncharge: e.target.checked})}
              />
              <span className="text-sm font-medium text-gray-700">มีสิทธิ์เป็น Incharge (คุมเวร)</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input 
                type="checkbox" 
                className="w-4 h-4 text-blue-600 rounded"
                checked={newNurse.isMtoF}
                onChange={e => setNewNurse({...newNurse, isMtoF: e.target.checked})}
              />
              <span className="text-sm font-medium text-gray-700">ทำงานเฉพาะ จันทร์-ศุกร์</span>
            </label>
          </div>
          <button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-md flex items-center justify-center gap-2 transition-colors mt-6">
            <Save size={18} /> บันทึกข้อมูล
          </button>
        </form>
      </div>

      <div className="w-full md:w-2/3 p-6 bg-white">
        <h2 className="text-lg font-bold mb-4 flex items-center gap-2 text-gray-800">
          <Users size={20} className="text-blue-600"/> รายชื่อบุคลากรปัจจุบัน ({nurses.length} คน)
        </h2>
        <div className="overflow-y-auto max-h-[500px] border border-gray-200 rounded-lg">
          <table className="w-full text-left border-collapse">
            <thead className="bg-gray-100 sticky top-0">
              <tr>
                <th className="p-3 border-b text-sm font-semibold text-gray-600">ชื่อ-นามสกุล</th>
                <th className="p-3 border-b text-sm font-semibold text-gray-600">ตำแหน่ง</th>
                <th className="p-3 border-b text-sm font-semibold text-gray-600">ทีม</th>
                <th className="p-3 border-b text-sm font-semibold text-gray-600">เงื่อนไข</th>
                <th className="p-3 border-b text-sm font-semibold text-gray-600 text-center">จัดการ</th>
              </tr>
            </thead>
            <tbody>
              {nurses.map(nurse => (
                <tr key={nurse.id} className="hover:bg-gray-50 border-b last:border-0">
                  <td className="p-3 font-medium text-gray-800">
                    {nurse.name}
                    {nurse.isIncharge && <UserCog size={14} className="inline ml-2 text-blue-500" title="Incharge" />}
                  </td>
                  <td className="p-3 text-sm text-gray-600">{nurse.role}</td>
                  <td className="p-3 text-sm text-gray-600">{nurse.team === 0 ? 'บริหาร' : `ทีม ${nurse.team}`}</td>
                  <td className="p-3 text-sm text-gray-600">
                    {nurse.isMtoF ? <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded text-xs">จ.-ศ.</span> : '-'}
                  </td>
                  <td className="p-3 text-center">
                    <button 
                      onClick={() => handleDeleteNurse(nurse.id)}
                      className="p-2 text-red-500 hover:bg-red-50 rounded-md transition-colors"
                      title="ลบพนักงาน"
                    >
                      <Trash2 size={18} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  // ==========================================
  // RENDER: หน้าตารางเวร (Schedule View)
  // ==========================================
  const renderSchedule = () => (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden relative mt-4">
      {/* Table Toolbar */}
      <div className="p-4 border-b flex flex-col md:flex-row justify-between items-center bg-white gap-4">
        <div className="flex items-center gap-3">
          <label className="font-semibold text-gray-700 flex items-center gap-2">
            <Calendar size={18} className="text-blue-600"/> เลือกเดือน:
          </label>
          <input 
            type="month" 
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="p-2 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
          />
        </div>
        
        <div className="flex gap-4 text-xs">
          <div className="flex items-center gap-1"><div className="w-3 h-3 bg-red-400 border border-red-500"></div> ละเมิดกฎ</div>
          <div className="flex items-center gap-1"><div className="w-3 h-3 bg-yellow-200"></div> Day (08-20)</div>
          <div className="flex items-center gap-1"><div className="w-3 h-3 bg-purple-200"></div> Night (20-08)</div>
          <div className="flex items-center gap-1"><div className="w-3 h-3 bg-gray-100 border border-gray-300"></div> วันหยุด</div>
        </div>
        
        <button 
          onClick={applyAutoPattern}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 font-medium transition-colors text-sm"
        >
          <RefreshCw size={16} /> จำลองจัด Pattern
        </button>
      </div>
      
      {/* Table Content */}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse min-w-[1000px]">
          <thead>
            <tr className="bg-gray-100 text-gray-700">
              <th className="border-b border-r p-2 sticky left-0 bg-gray-100 z-20 min-w-[150px] text-left">รายชื่อพยาบาล</th>
              <th className="border-b border-r p-2 bg-gray-100 min-w-[60px]">บทบาท</th>
              {Array.from({ length: daysInMonth }).map((_, i) => {
                // หาชื่อวันเพื่อแสดงสไตล์วันหยุด
                const [y, m] = selectedMonth.split('-');
                const dObj = new Date(y, parseInt(m)-1, i + 1);
                const isWknd = dObj.getDay() === 0 || dObj.getDay() === 6;
                return (
                  <th key={i} className={`border-b border-r p-1 min-w-[32px] text-center text-xs font-semibold ${isWknd ? 'text-red-500 bg-red-50/50' : ''}`}>
                    {i + 1}
                  </th>
                );
              })}
              <th className="border-b border-l-2 p-2 min-w-[50px] text-center text-blue-700">วันทำ<br/>การ</th>
              <th className="border-b p-2 min-w-[50px] text-center text-red-600">OT</th>
            </tr>
          </thead>
          <tbody>
            {nurses.map(nurse => {
              const summary = getSummary(nurse.id);
              return (
                <tr key={nurse.id} className="hover:bg-blue-50/50 transition-colors">
                  <td className="border-b border-r p-2 sticky left-0 bg-white z-10 font-medium whitespace-nowrap">
                    {nurse.name} 
                    {nurse.isIncharge && <UserCog size={14} className="inline ml-1 text-blue-500" title="Incharge" />}
                    <div className="text-[10px] text-gray-400 font-normal">
                      {nurse.team > 0 ? `ทีม ${nurse.team}` : 'บริหาร'}
                    </div>
                  </td>
                  <td className="border-b border-r p-2 text-[11px] text-center text-gray-600 bg-white">
                    {nurse.role}
                  </td>
                  
                  {Array.from({ length: daysInMonth }).map((_, dayIdx) => {
                    const shiftKey = schedule[nurse.id]?.[dayIdx] || '';
                    const shift = SHIFTS[shiftKey];
                    
                    const hasConsecutiveViolation = violations.has(`${nurse.id}-${dayIdx}-consecutive`);
                    const hasRestViolation = violations.has(`${nurse.id}-${dayIdx}-rest`);
                    const isViolation = hasConsecutiveViolation || hasRestViolation;

                    let cellClass = `border-b border-r p-0 relative cursor-pointer hover:opacity-80 select-none ${shift?.bg || 'bg-white'} ${shift?.text || ''}`;
                    if (isViolation) cellClass += ' border-[2px] border-red-500 bg-red-50';

                    return (
                      <td 
                        key={dayIdx} 
                        className={cellClass}
                        onClick={() => setSelectedCell({ nId: nurse.id, dayIdx })}
                      >
                        <div className="flex items-center justify-center w-full h-8 text-[12px] font-semibold">
                          {shift?.label}
                        </div>
                        {isViolation && (
                          <div className="absolute top-0 right-0 p-[2px]">
                              <AlertCircle size={10} className="text-red-600" />
                          </div>
                        )}
                      </td>
                    );
                  })}

                  <td className={`border-b border-l-2 p-2 text-center font-bold bg-white ${summary.finalDays >= REQUIRED_DAYS ? 'text-green-600' : 'text-gray-400'}`}>
                    {summary.finalDays}
                  </td>
                  <td className="border-b p-2 text-center font-bold text-red-600 bg-red-50/50">
                    {summary.finalOt}
                  </td>
                </tr>
              );
            })}
          </tbody>
          
          {/* Footer: สรุป Label State ด้านล่างตาราง */}
          <tfoot className="border-t-2 border-gray-300">
            {/* ตรวจสอบ Incharge */}
            <tr className="bg-gray-100">
              <td colSpan={2} className="border-b border-r p-2 text-right text-xs font-bold text-gray-700 sticky left-0 bg-gray-100 z-10">
                Incharge Check
              </td>
              {dailyInchargeCheck.map((hasInc, i) => (
                <td key={i} className="border-b border-r p-1 text-center bg-gray-100">
                  {hasInc ? <CheckCircle2 size={14} className="text-green-500 mx-auto" /> : <AlertCircle size={14} className="text-red-500 mx-auto" />}
                </td>
              ))}
              <td colSpan={2} className="border-b border-l-2 bg-gray-100"></td>
            </tr>

            {/* แสดงยอดรวมแต่ละประเภทเวร (Label States) */}
            {SUMMARY_LABELS.map((lbl, idx) => (
              <tr key={lbl.key} className="bg-white hover:bg-gray-50">
                <td colSpan={2} className="border-b border-r p-1 pr-3 text-right text-xs font-medium text-gray-600 sticky left-0 bg-white z-10">
                  รวม {lbl.label}
                </td>
                {Array.from({ length: daysInMonth }).map((_, dIdx) => {
                  let count = 0;
                  nurses.forEach(n => {
                    const shift = schedule[n.id]?.[dIdx];
                    if (!shift) return;
                    
                    // นับเวรตรงๆ
                    if (shift === lbl.key || (lbl.key === 'X' && shift === 'VAC')) {
                      count++;
                    } 
                    // นับเวรควบ
                    else if (lbl.key === 'ช' && (shift === 'ชบ' || shift === 'ชด')) count++;
                    else if (lbl.key === 'บ' && (shift === 'ชบ' || shift === 'บด')) count++;
                    else if (lbl.key === 'ด' && (shift === 'ชด' || shift === 'บด')) count++;
                  });
                  return (
                    <td key={dIdx} className="border-b border-r p-1 text-center text-xs text-gray-500 font-semibold">
                      {count > 0 ? count : ''}
                    </td>
                  );
                })}
                <td colSpan={2} className="border-b border-l-2"></td>
              </tr>
            ))}
          </tfoot>
        </table>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50 text-sm font-sans p-4">
      {/* App Header & Navigation */}
      <div className="max-w-full mx-auto bg-white p-4 rounded-xl shadow-sm border border-gray-200">
        <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2 mb-4">
          <CalendarDays className="text-blue-600" /> ระบบจัดตารางเวรพยาบาล
        </h1>
        
        <div className="flex space-x-2 border-b border-gray-200 overflow-x-auto">
          <button 
            onClick={() => setActiveTab('schedule')}
            className={`px-4 py-2 font-medium text-sm flex items-center gap-2 rounded-t-lg transition-colors whitespace-nowrap ${activeTab === 'schedule' ? 'bg-blue-50 text-blue-700 border-b-2 border-blue-600' : 'text-gray-500 hover:bg-gray-50'}`}
          >
            <CalendarDays size={18} /> ตารางเวร
          </button>
          <button 
            onClick={() => setActiveTab('staff')}
            className={`px-4 py-2 font-medium text-sm flex items-center gap-2 rounded-t-lg transition-colors whitespace-nowrap ${activeTab === 'staff' ? 'bg-blue-50 text-blue-700 border-b-2 border-blue-600' : 'text-gray-500 hover:bg-gray-50'}`}
          >
            <Users size={18} /> จัดการบุคลากร
          </button>
          <button 
            onClick={() => setActiveTab('export')}
            className={`px-4 py-2 font-medium text-sm flex items-center gap-2 rounded-t-lg transition-colors whitespace-nowrap ${activeTab === 'export' ? 'bg-green-50 text-green-700 border-b-2 border-green-600' : 'text-gray-500 hover:bg-gray-50'}`}
          >
            <FileSpreadsheet size={18} /> ส่งออกข้อมูล
          </button>
        </div>
      </div>

      {activeTab === 'schedule' && renderSchedule()}
      {activeTab === 'staff' && renderManageStaff()}
      {activeTab === 'export' && renderExport()}

      {/* Floating Shift Selector Modal */}
      {selectedCell && (
        <div className="fixed inset-0 bg-black/20 z-50 flex items-center justify-center" onClick={() => setSelectedCell(null)}>
          <div className="bg-white rounded-xl shadow-xl p-4 w-80" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-4 border-b pb-2">
              <h3 className="font-semibold text-gray-800">
                เลือกเวร: {nurses.find(n => n.id === selectedCell.nId)?.name} 
                <span className="text-gray-500 font-normal ml-1">(วันที่ {selectedCell.dayIdx + 1})</span>
              </h3>
              <button onClick={() => setSelectedCell(null)} className="text-gray-400 hover:text-gray-600"><X size={20}/></button>
            </div>
            <div className="grid grid-cols-4 gap-2">
              <button 
                className="col-span-4 p-2 rounded border border-gray-200 hover:bg-gray-50 text-gray-600 flex justify-center items-center gap-2 font-medium"
                onClick={() => handleShiftSelect('')}
              >
                <X size={16}/> ล้างค่า (ว่าง)
              </button>
              {SHIFT_KEYS.map(key => (
                <button
                  key={key}
                  onClick={() => handleShiftSelect(key)}
                  className={`p-2 rounded font-bold ${SHIFTS[key].bg} ${SHIFTS[key].text} hover:opacity-80 transition-opacity border border-black/5`}
                >
                  {SHIFTS[key].label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Custom Confirmation Modal */}
      {confirmModal.isOpen && (
        <div className="fixed inset-0 bg-black/50 z-[60] flex items-center justify-center">
          <div className="bg-white rounded-xl p-6 w-96 shadow-xl">
            <h3 className="text-lg font-bold text-gray-800 mb-4">ยืนยันการทำรายการ</h3>
            <p className="text-gray-600 mb-6">{confirmModal.text}</p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setConfirmModal({ isOpen: false, text: '', action: null })}
                className="px-4 py-2 bg-gray-100 text-gray-700 rounded hover:bg-gray-200 font-medium transition-colors"
              >
                ยกเลิก
              </button>
              <button
                onClick={confirmModal.action}
                className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 font-medium transition-colors"
              >
                ตกลง
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
