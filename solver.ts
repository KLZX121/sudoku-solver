import { log, table } from "console";
import * as fs from "fs";
import { performance } from "perf_hooks";

type HouseType = 'row' | 'col' | 'cell' | 'board';

const FILE = './sudoku_files/hard.txt';

try {
  // read and format data
  const sudoku_data = fs.readFileSync(FILE, 'utf8')
  let sudoku_board = sudoku_data.split('\r\n').map((row: string) => row.split(' ').map((num: string) => parseInt(num)));

  solve(sudoku_board);

} catch (err) {
  console.error(err);
}

// solving algorithm
function solve(board: number[][]) {
  log(`Inputted Board: (${FILE})`);
  table(board);

  // start timer
  const startTime = performance.now();
  
  let i = 0;
  let cleanRun = false;
  let candidateBoard: number[][][] = [];

  while (!checkCompletion(board) && !cleanRun) {
    solveCycle();
  }

  function solveCycle() {
    cleanRun = true;
    let newBoard;
    // initialise solve
    candidateBoard = genCandidates(board);
    newBoard = naiveSub(board, candidateBoard);

    if (newBoard) {
      cleanRun = false;
      board = newBoard;
      candidateBoard = genCandidates(board);
      newBoard = lineSub(newBoard, candidateBoard);
    } else {
      newBoard = lineSub(board, candidateBoard)
    }

    while (newBoard) {
      cleanRun = false;
      i++;

      board = newBoard as number[][];

      candidateBoard = genCandidates(board);
      newBoard = naiveSub(board, candidateBoard);
      if (newBoard) {
        candidateBoard = genCandidates(board);
        newBoard = lineSub(newBoard, candidateBoard);
      } else {
        newBoard = lineSub(board, candidateBoard);
      }
    }
  }
  
  // end timer
  const endTime = performance.now();
  log(`\nFinished in ${(endTime - startTime).toFixed(4)} ms with ${i} iterations`);

  const completedNum = (81 - countInstances('board', board, 0, 0, 0));
  log(`Completion: ${((completedNum/81) * 100).toFixed(2)}% (${completedNum}/81)`);
  log('\nFinal Board:');
  table(board);

  if (completedNum !== 81) {
    log('\nFinal Candidates:');
    table(candidateBoard);
  }
}


// solve functions


// subs candidates into board using candidate board, 
// subs when only one candidate is present, OR if one candidate in entire cell
// returns new board or 0 if no operations made
function naiveSub(board: number[][], candidateBoard: number[][][]): number[][] | 0 {
  let operationCount = 0;

  // create deep copy of board
  let newBoard = JSON.parse(JSON.stringify(board));

  for (let i = 0; i < 9; i++) {
    for (let j = 0; j < 9; j++) {
      if (board[i]![j]! !== 0) continue;

      const candidates = candidateBoard[i]![j]!;

      // cell
      const cell = readCellCand(candidateBoard, i, j).flat(Infinity) as number[];
      const uniqueCandidates = cell.filter((cand, _, arr) => (cand !== -1) && (arr.indexOf(cand) == arr.lastIndexOf(cand)));
      const commonUniqueCand = candidates.filter(x => uniqueCandidates.includes(x))[0];

      // if only one possible candidate exists, then substitute into the board
      if (candidates.length == 1) {
        newBoard[i]![j]! = candidates[0];
        operationCount++;
      } else if (commonUniqueCand){
        // if unique candidate exists then sub in
        newBoard[i]![j]! = commonUniqueCand;
        operationCount++;
      }
    }
  }

  if (operationCount) {
    return newBoard;
  } else {
    return 0;
  }
}
// subs candidates into board using row and column rules,
// finds candidates required for 1-9 in each col and row,
// and that have no other possible space in that col/row
function lineSub(board: number[][], candidateBoard: number[][][]): number[][] | 0 {
  let operationCount = 0;
  let newBoard = JSON.parse(JSON.stringify(board));
  let candBoardCopy = JSON.parse(JSON.stringify(candidateBoard));

  for (let a = 0; a < 9; a++) {
    // search row
    const candidateRowFlat = candidateBoard[a]?.flat(Infinity) as number[];
    const uniqueRowCandidates = candidateRowFlat.filter((cand, _, arr) => (cand !== -1) && (arr.indexOf(cand) == arr.lastIndexOf(cand)));

    uniqueRowCandidates.forEach(cand => {
      candidateBoard[a]?.forEach((col, j) => {
        if (col.includes(cand)) {
          newBoard[a][j] = cand;
          //candBoardCopy[a]![j]?.splice(col.indexOf(cand), 1);
          operationCount++;
        }
      })
    })

    // search col
    const candidateCol = readColCand(candBoardCopy, a);
    const candidateColFlat = candidateCol.flat(Infinity) as number[];
    const uniqueColCandidates = candidateColFlat.filter((cand, _, arr) => (cand !== -1) && (arr.indexOf(cand) == arr.lastIndexOf(cand)));

    uniqueColCandidates.forEach(cand => {
      candidateCol.forEach((row, i) => {
        if (row.includes(cand)) {
          newBoard[i][a] = cand;
          operationCount++;
        }
      })
    })
  }

  if (operationCount) {
    return newBoard;
  } else {
    return 0;
  }
}

// generate candidate numbers
function genCandidates(board: number[][]): number[][][] {
  let candidateBoard = board.map((row: number[]) => row.map((num: number) => num > 0 ? [-1] : []));
  
  // generate all possible candidates
  for (let i = 0; i < 9; i++) {
    const rowHouse = readRow(board, i);
    for (let j = 0; j < 9; j++) {
      // skip if number already exists
      if (candidateBoard[i]![j]![0] == -1) continue;

      const colHouse = readCol(board, j);
      const cellHouse = readCell(board, i, j);

      const fullHouse = rowHouse.concat(colHouse, cellHouse);

      // run through candidate numbers
      for (let n = 1; n < 10; n++) {
        if (!fullHouse.includes(n)) candidateBoard[i]![j]!.push(n);
      }
    }
  }

  // keep applying reduction algorithms to candidates until unable to
  let isReducing = (lineElim(candidateBoard) !== 0) || (hiddenPair(candidateBoard) !== 0);

  while (isReducing) {
    isReducing = false;

    let lineElimed = lineElim(candidateBoard);
    if (lineElimed) {
      isReducing = true;
      candidateBoard = lineElimed;
    }

    let hiddenPaired = hiddenPair(candidateBoard);
    if (hiddenPaired) {
      isReducing = true;
      candidateBoard = hiddenPaired;
    }
  }

  return candidateBoard
}
// refine candidates by eliminating line candidates 
// (if all possible candidates of a number in a cell lie on a row/col, 
// then other cells in that row/col cannot have that number)
function lineElim(candidateBoard: number[][][]): number[][][] | 0 {
  // lists candidates (k) in each row (i) and cell (j) that can be eliminated from other cells in that row
  let eliminableRows: number[][][] = [...Array(9)].map(() => [...Array(3)].map(() => []));
  // similar for col
  let eliminableCols: number[][][] = [...Array(9)].map(() => [...Array(3)].map(() => []));

  // iterate through board and generate all eliminable candidates
  for (let i = 0; i < 9; i++) {
    for (let j = 0; j < 9; j++) {
      const candidates = candidateBoard[i]![j]!;

      if (candidates[0] == -1) continue;

      // iterate through candidates
      for (let k = 0; k < candidates.length; k++) {
        const cand = candidates[k]!;

        const cellI = Math.floor(i / 3);
        const cellJ = Math.floor(j / 3);

        // total cell instances
        const totalCellNum = countInstances('cell', candidateBoard, i, j, cand);
        
        // count row/col instances
        const rowNum = countInstances('row', candidateBoard, i, j, cand, true);
        if (totalCellNum == rowNum && !eliminableRows[i]![cellJ]?.includes(cand)) {
          eliminableRows[i]![cellJ]?.push(cand);
          //log(`row ${i} cell ${cellJ} num ${cand} from ${candidates}`)

        } else {
          const colNum = countInstances('col', candidateBoard, i, j, cand, true);
          
          if (totalCellNum == colNum && !eliminableCols[j]![cellI]?.includes(cand)) {
            eliminableCols[j]![cellI]?.push(cand);
            //log(`col ${i} cell ${cellI} num ${cand} from ${candidates}`)
          }
        }
      }
    }
  }

  //table(eliminableRows)
  //table(eliminableCols)
  let operationCount = 0;

  let newCandidateBoard = JSON.parse(JSON.stringify(candidateBoard));

  for (let i = 0; i < 9; i++) {
    const cellI = Math.floor(i / 3);
    const eliminableRow = eliminableRows[i]!;
    for (let j = 0; j < 9; j++) {
      let candidates = newCandidateBoard[i]![j]!;
      if (candidates[0] == -1) continue;

      const cellJ = Math.floor(j / 3);
      const eliminableCol = eliminableCols[j]!;

      const elims = eliminableRow.toSpliced(cellJ, 1).concat(eliminableCol.toSpliced(cellI, 1)).flat();
      candidates.forEach((cand: number, ind: number) => {
        if (elims.includes(cand)) {
          candidates.splice(ind, 1);
          operationCount++;
        }
      })
    }
  }

  //table(candidateBoard)
  if (operationCount) {
    return newCandidateBoard;
  } else {
    return 0;
  }
}
// isolates hidden pairs
// if a pair (two candidates) are only present on two squares,
// then no other candidates can be on those squares
function hiddenPair(candidateBoard: number[][][]): number[][][] | 0 {
  let operationCount = 0;

  let newCandidateBoard = JSON.parse(JSON.stringify(candidateBoard));

  // iterate cells
  for (let i = 0; i < 9; i++) {
    const cellRowStart = Math.floor(i / 3)*3;
    const cellColStart = (i % 3)*3;

    let cell: number[][] = readCellCand(newCandidateBoard, cellRowStart, cellColStart);
    let cellFlat: number[] = cell.flat();

    // get all candidates in cell
    let candidateSet = [...new Set(cellFlat)];
    candidateSet.indexOf(-1) !== -1 ? candidateSet.splice(candidateSet.indexOf(-1), 1) : null;
    candidateSet.sort((a, b) => a-b);
    //log(candidateSet)

    // only works with 2 pairs
    if (candidateSet.length <= 3) continue;

    // find indices of each occurence of the candidate
    let candInd: number[][] = [...Array(candidateSet.length)].map(x => []);
    cell.forEach((unit, unitI) => {
        for (let i = 0; i < unit.length; i++) {
          if (unit[i] !== -1) {
            candInd[candidateSet.indexOf(unit[i]!)]?.push(unitI);
          }
        }
    });
    // filter out all the non pairs
    if (candInd.filter(ind => ind.length == 2).length < 2) continue;

    // find pairs
    let pairCount: number[] = Array(candidateSet.length).fill(0);
    let pairId = 0;
    for (let i = 0; i < candInd.length-1; i++) {
      for (let j = i+1; j < candInd.length; j++) {
        if (candInd[j]?.length !== 2) continue;
        
        if (candInd[i]?.toString() == candInd[j]?.toString()) {
          pairId++;
          pairCount[i]! = pairId;
          pairCount[j]! = pairId;
        }
      }
    }

    if (!pairId) continue;

    // sub into candidate board
    for (let i = 1; i <= pairId; i++) {
      // get indices of the candidate pair in candidateSet
      let numI1 = pairCount.indexOf(i);
      let numI2 = pairCount.lastIndexOf(i);

      // get indices of the pair inside the cell
      let cellUnits = candInd[numI1];

      // the actual pair of numbers
      let pair = [candidateSet[numI1], candidateSet[numI2]];

      cellUnits?.forEach(unitI => {
        let unitRow = cellRowStart + Math.floor(unitI / 3);
        let unitCol = cellColStart + unitI % 3;
        if (newCandidateBoard[unitRow][unitCol].toString() !== pair.toString()) {
          newCandidateBoard[unitRow][unitCol] = pair;
          operationCount++;
        }
      });
    }

    /* table(cell)
    log(candidateSet)
    log(candInd)
    log(pairCount)
    table(newCandidateBoard); */
  }  

  if (operationCount) {
    return newCandidateBoard;
  } else {
    return 0;
  }
}


// helper functions


// returns an array of all numbers in rowI of the board
// if cell confined, then only returns numbers in the row of the cell at (rowI, colI)
function readRow(board: number[][], rowI: number, cellConfined: boolean = false, colI: number = 0): number[] {
  let row: number[] = board[rowI]!;

  if (cellConfined) {
    let cellStartCol = Math.floor(colI / 3)*3;
    row = row.slice(cellStartCol, cellStartCol + 3);
  }

  return row;
}
function readRowCand(board: number[][][], rowI: number, cellConfined: boolean = false, colI: number = 0): number[][] {
  let row: number[][] = board[rowI]!;

  if (cellConfined) {
    let cellStartCol = Math.floor(colI / 3)*3;
    row = row.slice(cellStartCol, cellStartCol + 3);
  }

  return row;
}
function readCol(board: number[][], colI: number, cellConfined: boolean = false, rowI: number = 0): number[] {
  let col: number[] = [];

  board.forEach((row, i) => {
    if (cellConfined) {
      let cellStartRow = Math.floor(rowI / 3)*3;
      if (i < cellStartRow || i >= cellStartRow+3) return;
    }
    col.push(row[colI]!)
  });

  return col;
}
function readColCand(board: number[][][], colI: number, cellConfined: boolean = false, rowI: number = 0): number[][] {
  let col: number[][] = [];

  board.forEach((row, i) => {
    if (cellConfined) {
      let cellStartRow = Math.floor(rowI / 3)*3;
      if (i < cellStartRow || i >= cellStartRow+3) return;
    }
    col.push(row[colI]!)
  });

  return col;
}
// returns the 3x3 cell which rowI colI is in
function readCell(board: number[][], rowI: number, colI: number): number[] {
  let cell: number[] = [];

  let startRowI = Math.floor(rowI / 3)*3;
  let startColI = Math.floor(colI / 3)*3;

  for (let i = startRowI; i < startRowI+3; i++) {
    for (let j = startColI; j < startColI+3; j++) {
      cell.push(board[i]![j]!);
    }
  }

  return cell
}
function readCellCand(board: number[][][], rowI: number, colI: number): number[][] {
  let cell: number[][] = [];

  let startRowI = Math.floor(rowI / 3)*3;
  let startColI = Math.floor(colI / 3)*3;

  for (let i = startRowI; i < startRowI+3; i++) {
    for (let j = startColI; j < startColI+3; j++) {
      cell.push(board[i]![j]!);
    }
  }

  return cell
}
// returns amount of a number in a house at rowI colI
function countInstances(houseType: HouseType, board: number[][] | number[][][], rowI: number, colI: number, num: number, cellConfined: boolean = false): number {
  let house: number[] = [];
  // check if board or candidate board
  if (typeof board[0]![0] == 'number') {
    if (houseType == 'row') {
      house = readRow(board as number[][], rowI, cellConfined, colI);
    } else if (houseType == 'col') {
      house = readCol(board as number[][], colI, cellConfined, rowI);
    } else if (houseType == 'cell') {
      house = readCell(board as number[][], rowI, colI);
    } else if (houseType == 'board') {
      house = board.flat(Infinity) as number[];
    }
  } else {
    if (houseType == 'row') {
      house = readRowCand(board as number[][][], rowI, cellConfined, colI).flat();
    } else if (houseType == 'col') {
      house = readColCand(board as number[][][], colI, cellConfined, rowI).flat();
    } else if (houseType == 'cell') {
      house = readCellCand(board as number[][][], rowI, colI).flat();
    }
  }
  
  let count:number = 0;

  for (let i = 0; i < house.length; i++) {
    if (house[i] == num) count++;
  }

  return count;
}

function checkCompletion(board: number[][]): boolean {
  const boardFlat = board.flat(Infinity) as number[];
  const boardSum = boardFlat.reduce((a, b) => a+b, 0);

  return boardSum == 405;
}