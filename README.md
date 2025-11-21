# Sudoku Solver
### Small 9x9 Sudoku solver in TypeScript with Node.js

coded this up in half a day so it's lacking a UI and stuff but should work with most [well-posed](https://en.wikipedia.org/wiki/Well-posed_problem) 9x9 Sudoku puzzles

thought of the idea while playing the [NYT games](https://www.nytimes.com/puzzles/sudoku)
1. Download files and run `npm install`
2. Format Sudoku in a .txt file (see the `sudoku_files` folder for examples)
3. Change constant `FILE` in `solver.ts` to filepath to the .txt
4. Run with `npm start`