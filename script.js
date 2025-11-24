// DOM Elements
const mainDisplay = document.getElementById('main-display');
const historyDisplay = document.getElementById('history-display');
const historyList = document.getElementById('history-list');
const memoryStatus = document.getElementById('memory-status');
const themeToggle = document.getElementById('theme-toggle');
const body = document.body;

// State Variables
let currentInput = '0';
let previousInput = '';
let operator = null;
let isNewCalculation = true;
let history = []; 
let memoryValue = 0; 
const MAX_HISTORY = 5;
const MAX_DIGITS = 15; // Batasan jumlah digit yang ditampilkan
let fullExpressionHistory = ''; 

// --- Fungsi Kalkulasi Inti (Perbaikan Format Hasil) ---

function calculateResult() {
    // 1. Siapkan Ekspresi untuk Evaluasi
    let expressionToEvaluate = fullExpressionHistory.replace('×', '*').replace('÷', '/');
    expressionToEvaluate += currentInput;
    expressionToEvaluate = expressionToEvaluate.trim().replace(/[\+\-\*\/]$/, '');

    if (expressionToEvaluate === '' || expressionToEvaluate === currentInput) {
        if (currentInput !== '0' && currentInput !== '') {
            // Format currentInput sebelum dimasukkan ke history
            const formattedInput = parseFloat(currentInput).toFixed(10).replace(/\.?0+$/, "");
            addHistory(`${formattedInput} = ${formattedInput}`);
        }
        fullExpressionHistory = '';
        isNewCalculation = true;
        return;
    }

    try {
        const result = eval(expressionToEvaluate);
        
        if (result === Infinity || result === -Infinity) {
            mainDisplay.innerText = "Error: Division by zero";
            historyDisplay.innerText = '';
            resetState(true);
            return;
        }

        // Pembulatan untuk menghindari masalah floating point JS
        const finalResult = parseFloat(result.toFixed(10)); 
        const formattedResult = finalResult.toFixed(10).replace(/\.?0+$/, "");

        // 3. Update Tampilan dan Riwayat
        const displayExpression = expressionToEvaluate.replace('*', '×').replace('/', '÷');
        // Gunakan formattedResult untuk tampilan history
        let historyEntryText = `${displayExpression} = ${formattedResult}`; 
        
        currentInput = finalResult.toString(); // State tetap menggunakan nilai penuh
        previousInput = ''; 
        operator = null; 
        isNewCalculation = true;
        fullExpressionHistory = ''; 

        // Tampilan utama menggunakan formattedResult agar rapi
        mainDisplay.innerText = formattedResult; 
        historyDisplay.innerText = displayExpression + ' =';
        
        addHistory(historyEntryText);

    } catch (error) {
        mainDisplay.innerText = "Error";
        console.error(error);
        resetState(true);
    }
}

// --- Fungsi Penanganan Input (Tidak ada perubahan) ---
function handleDigit(digit) {
    if (mainDisplay.innerText.startsWith('Error')) { resetState(); }

    if (isNewCalculation || currentInput === '0') {
        currentInput = (digit === '00' ? '0' : digit);
        if (currentInput !== '0') { isNewCalculation = false; }
    } else {
        if (currentInput.length < MAX_DIGITS) { currentInput += digit; }
    }
    mainDisplay.innerText = currentInput;
}

function handleOperator(nextOperator) {
    if (mainDisplay.innerText.startsWith('Error')) { resetState(); }
    
    // Logika Persen
    if (nextOperator === '%') {
        if (currentInput === '0' && fullExpressionHistory === '') return; 

        const currentNumber = parseFloat(currentInput);

        if (fullExpressionHistory) {
            const expForBase = fullExpressionHistory.replace(/[\+\-\*\/]$/, ''); 
            let baseValue;
            try {
                baseValue = eval(expForBase.replace('×', '*').replace('÷', '/'));
            } catch (e) {
                baseValue = parseFloat(currentInput); 
            }

            const valPercent = baseValue * (currentNumber / 100);
            
            // Perbaikan kecil pada logika persen agar tidak menghapus ekspresi penuh
            const opSign = fullExpressionHistory.slice(-1);
            const expressionWithoutLastOp = fullExpressionHistory.slice(0, -1);
            
            // Coba identifikasi angka terakhir untuk diganti dengan valPercent
            const lastNumberMatch = expressionWithoutLastOp.match(/(\d+\.?\d*)$/);
            
            if (lastNumberMatch) {
                // Ganti angka terakhir sebelum operator dengan nilai persen
                const newExp = expressionWithoutLastOp.slice(0, -lastNumberMatch[0].length) + valPercent + opSign;
                fullExpressionHistory = newExp.toString();
            } else {
                fullExpressionHistory = currentInput + '%';
            }
            
            currentInput = valPercent.toFixed(10).replace(/\.?0+$/, ""); 
            historyDisplay.innerText = fullExpressionHistory.replace('*', '×').replace('/', '÷');
            
        } else {
            currentInput = (currentNumber / 100).toFixed(10).replace(/\.?0+$/, "");
            historyDisplay.innerText = '';
        }
        
        mainDisplay.innerText = currentInput;
        isNewCalculation = true;
        
        if (fullExpressionHistory && nextOperator === '%') {
            calculateResult();
        }
        
        return; 
    }
    
    // Logika Operator Normal
    if (isNewCalculation && fullExpressionHistory !== '') {
        fullExpressionHistory = fullExpressionHistory.slice(0, -1) + nextOperator;
    } else {
        fullExpressionHistory += currentInput + nextOperator;
    }
    
    previousInput = currentInput; 
    isNewCalculation = true;
    
    historyDisplay.innerText = fullExpressionHistory.replace('*', '×').replace('/', '÷');
    mainDisplay.innerText = '0';
}

function handleClear(type) {
    if (type === 'C') {
        resetState();
        fullExpressionHistory = ''; 
        historyDisplay.innerText = '';
        mainDisplay.innerText = '0';
    } else if (type === 'CE') {
        currentInput = '0';
        mainDisplay.innerText = '0';
        isNewCalculation = true;
    }
}

function handleDecimal() {
    if (mainDisplay.innerText.startsWith('Error')) { resetState(); }
    if (isNewCalculation) {
        currentInput = '0.';
        isNewCalculation = false;
    } else if (!currentInput.includes('.')) {
        currentInput += '.';
    }
    mainDisplay.innerText = currentInput;
}

function resetState(errorState = false) {
    currentInput = '0';
    previousInput = '';
    operator = null;
    isNewCalculation = true;
    fullExpressionHistory = '';
    if (!errorState) {
        mainDisplay.innerText = '0';
    }
}

// --- HISTORY & MEMORY FUNCTION (Perbaikan Logika Recall) ---

function addHistory(entry) {
    history.unshift(entry);
    if (history.length > MAX_HISTORY) {
        history.pop();
    }
    renderHistory();
}

function renderHistory() {
    historyList.innerHTML = '';
    
    if (history.length === 0) {
        historyList.innerHTML = '<li style="cursor: default;">Kosong</li>';
        return;
    }

    history.forEach((entry) => {
        const li = document.createElement('li');
        li.innerText = entry.replace('*', '×').replace('/', '÷'); 
        
        li.addEventListener('click', () => {
            // 1. Cek apakah ini entri perhitungan biasa (ada '=')
            const resultPart = entry.split('=')[1];
            if (resultPart) {
                 const result = resultPart.trim();
                 mainDisplay.innerText = result;
                 currentInput = result;
            } 
            // 2. Cek apakah ini entri Memori (M = ...)
            else if (entry.includes('(M =')) {
                 const match = entry.match(/\(M = ([\d\.\-]+)\)/);
                 if (match) {
                     mainDisplay.innerText = match[1];
                     currentInput = match[1];
                 }
            }
            // 3. Cek apakah ini entri MR (Memanggil nilai memori)
            else if (entry.startsWith('MR:')) {
                 const mrMatch = entry.match(/Nilai memori ([\d\.\-]+) dipanggil/);
                 if (mrMatch) {
                     mainDisplay.innerText = mrMatch[1];
                     currentInput = mrMatch[1];
                 }
            } 
            else {
                 mainDisplay.innerText = '0';
                 currentInput = '0';
            }
           
            historyDisplay.innerText = '';
            resetState(false); 
            isNewCalculation = true;
        });
        historyList.appendChild(li);
    });
}

function memoryFunction(func) {
    const currentNumber = parseFloat(currentInput);

    if (mainDisplay.innerText.startsWith('Error')) return;

    // Pastikan angka yang dicatat di history terformat rapi
    const formattedCurrentNumber = isNaN(currentNumber) ? '0' : currentNumber.toFixed(4).replace(/\.?0+$/, "");
    
    switch (func) {
        case 'M+':
            if (!isNaN(currentNumber)) {
                memoryValue += currentNumber;
                updateMemoryStatus();
                isNewCalculation = true;
                const formattedMemory = memoryValue.toFixed(4).replace(/\.?0+$/, "");
                addHistory(`M+ ${formattedCurrentNumber} (M = ${formattedMemory})`); 
            }
            break;
        case 'M-':
            if (!isNaN(currentNumber)) {
                memoryValue -= currentNumber;
                updateMemoryStatus();
                isNewCalculation = true;
                const formattedMemory = memoryValue.toFixed(4).replace(/\.?0+$/, "");
                addHistory(`M- ${formattedCurrentNumber} (M = ${formattedMemory})`);
            }
            break;
        case 'MR':
            const formattedMemoryRecall = memoryValue.toFixed(4).replace(/\.?0+$/, "");
            mainDisplay.innerText = formattedMemoryRecall;
            currentInput = memoryValue.toString();
            isNewCalculation = true;
            addHistory(`MR: Nilai memori ${formattedMemoryRecall} dipanggil`);
            break;
        case 'MC':
            const oldMemory = memoryValue;
            memoryValue = 0;
            updateMemoryStatus();
            const formattedOldMemory = oldMemory.toFixed(4).replace(/\.?0+$/, "");
            addHistory(`MC: Memori dibersihkan (Sebelumnya: ${formattedOldMemory})`);
            break;
    }
}

function updateMemoryStatus() {
    if (memoryValue !== 0) {
        memoryStatus.innerText = `[M: ${memoryValue.toFixed(2).replace(/\.?0+$/, "")}]`;
    } else {
        memoryStatus.innerText = '';
    }
}

// --- Keyboard Support (Tidak ada perubahan) ---
document.addEventListener('keydown', (event) => {
    const key = event.key;
    
    if (/[0-9]/.test(key)) {
        handleDigit(key);
    } else if (key === '.') {
        handleDecimal();
    } 
    else if (key === '+' || key === '-' || key === '*' || key === '/') {
        handleOperator(key);
    } else if (key === '%') {
        handleOperator('%');
    }
    else if (key === 'Enter' || key === '=') {
        event.preventDefault();
        calculateResult();
    } 
    else if (key === 'Delete' || key === 'c' || key === 'C') {
        handleClear('C');
    } 
    else if (key === 'Backspace') {
        if (currentInput.length > 1 && !isNewCalculation) {
            currentInput = currentInput.slice(0, -1);
        } else {
            currentInput = '0';
            isNewCalculation = true;
        }
        mainDisplay.innerText = currentInput;
    }
});

// --- Theme Toggle Functionality (Tidak ada perubahan) ---
themeToggle.addEventListener('change', () => {
    if (themeToggle.checked) {
        body.classList.add('soft-yellow-theme');
    } else {
        body.classList.remove('soft-yellow-theme');
    }
});

// Inisialisasi tampilan
resetState();
renderHistory();
updateMemoryStatus();