// Class created for logic and API
class WordleGame {

    // this constructor runs when we do "new WordleGame()" - sets up starting values
    constructor() {
        this.targetWord = "";           // stores the secret word fetched from the API
        this.guesses = [];              // array that stores user guesses
        this.maxGuesses = 6;            // player gets 6 attempts
        this.usedLetters = {};          // map that tracks used letters and their status
    }

    // init() resets all game data
    // async because it needs to wait for the API to return a word (Slide 244)
    async init() {
        this.guesses = [];                                                  // clear guess history
        this.usedLetters = {};                                              // clear used letter map
        document.getElementById("message").textContent = "";               // clear any win/loss message
        document.getElementById("restart-btn").style.display = "none";     // hide Play Again button
        document.getElementById("check-btn").disabled = false;             // re-enable Check Guess button

        this.createBoardUI();                   // rebuild the 6x5 tile grid
        this.createKeyboardUI();                // rebuild the letter keyboard
        await this.fetchWordFromAPI();          // wait for a new word before game can start (Slide 244)
    }

    // this uses the Fetch API to get a random 5-letter word
    // fetch -> res.text() -> JSON.parse() (Slide 242)
    async fetchWordFromAPI() {
        try {
            const response = await fetch('https://random-word-api.herokuapp.com/word?length=5');   // call the API
            const responseText = await response.text();                                             // get response as a string 
            const data = JSON.parse(responseText);                                                  // convert string into a JS object 
            this.targetWord = data[0].toUpperCase();                                                // grab first word and make it uppercase

            // display answer in console so we can test
            console.log("DEBUG Mode - Answer:", this.targetWord);

        } catch (error) {
            this.targetWord = "CHAIR"; // fallback word if API fails
            console.log("API Error, Answer is:", this.targetWord);
        }
    }

    // this builds the 6x5 grid of tiles inside the #board div
    createBoardUI() {
        const board = document.getElementById("board");     // grab board container from HTML
        board.innerHTML = "";                               // clear board before rebuilding so tiles don't duplicate on Play Again
        for (let i = 0; i < 6; i++) {                      // outer loop: 6 rows, one per guess
            const row = document.createElement("div");     // create a new div for the row
            row.className = "row";                         // assign CSS class for the 5-column grid layout (slide 248 refrence)
            for (let j = 0; j < 5; j++) {                  // inner loop: 5 tiles per row, one per letter
                const tile = document.createElement("div");    // create a tile div for each letter slot
                tile.className = "tile";                        // assign CSS class for tile styling
                tile.id = `tile-${i}-${j}`;                    // unique ID like "tile-0-2" so renderLastGuess() can find this exact tile later
                row.appendChild(tile);                          // attach tile into its row
            }
            board.appendChild(row);                        // attach completed row into the board
        }
    }

    // this builds keyboard inside the #keyboard div (refrenced slide 149 - foreach/array)
    createKeyboardUI() {
        const kb = document.getElementById("keyboard");                    // container from HTML
        kb.innerHTML = "";                                                  // clear existing keys 
        const alpha = "QWERTYUIOPASDFGHJKLZXCVBNM".split("");              // split alphabet string into array of individual letters (Slide 149)

        alpha.forEach(char => {                                 // iterate over each letter using .forEach() (Slide 149)
            const key = document.createElement("div");          // create a new div for each key
            key.className = "key";                              // assign CSS class for key styling
            key.textContent = char;                             // display the letter visually on the key
            key.id = `key-${char}`;                             // unique ID like "key-Q" so renderLastGuess() can find and recolor it
            kb.appendChild(key);                                // attach key into the keyboard container
        });
    }

    // this checks the user's guess against the target word
    processGuess(guess) {
        if (guess.length !== 5) {           // validate that input is exactly 5 letters
            this.showMessage("Must be 5 letters!");
            return;
        }

        const result = new Array(5).fill("absent");     // start all 5 positions as "absent" by default
        const targetArr = this.targetWord.split("");    // split target word into array for letter-by-letter comparison
        const guessArr = guess.split("");               // split guess into array for letter-by-letter comparison
        const targetCount = {};                         // map to track how many of each letter are left unmatched

        // no double counting
        targetArr.forEach(c => targetCount[c] = (targetCount[c] || 0) + 1);

        // correct letter in the correct position
        guessArr.forEach((char, i) => {
            if (char === targetArr[i]) {                    // letter matches at same index
                result[i] = "correct";                      // mark as correct
                targetCount[char]--;                        // reduce count so this letter can't be matched again
                this.updateKeyColorMap(char, "correct");    // update keyboard key to color
            }
        });

        // correct letter but wrong position
        guessArr.forEach((char, i) => {
            if (result[i] !== "correct") {                  // skip positions already marked correct
                if (targetCount[char] > 0) {                // letter exists in the word but in wrong spot
                    result[i] = "present";                          // mark as present
                    targetCount[char]--;                           
                    this.updateKeyColorMap(char, "present");        // update keyboard key to color
                } else {
                    this.updateKeyColorMap(char, "absent");         // letter not in word at all, mark keyboard key absent
                }
            }
        });

        this.guesses.push({ word: guess, result: result }); // save this guess and its color results to the history array
        this.renderLastGuess();                              // update the board tiles visually
        this.checkGameStatus(guess);                         // check if player has won or used all guesses
    }

    // this saves the best known status for each letter in a map
    // makes sure that the colors dont change (ex correct becoming present)
    updateKeyColorMap(char, status) {
        if (this.usedLetters[char] === "correct") return;   
        this.usedLetters[char] = status;                    // store the best status for this letter
    }

    // this updates the board tiles and keyboard colors after each guess
    renderLastGuess() {
        const row = this.guesses.length - 1;    
        const current = this.guesses[row];      

        current.word.split("").forEach((char, i) => {
            const tile = document.getElementById(`tile-${row}-${i}`);  // find the tile using its unique ID
            tile.textContent = char;                                     // show the guessed letter in the tile
            tile.classList.add(current.result[i]);                       // apply correct/present/absent CSS color class
        });

        // Update keyboard colors based on the usedLetters map
        Object.keys(this.usedLetters).forEach(char => {            // iterate over all letters that have been used
            const key = document.getElementById(`key-${char}`);    // find the keyboard key by its unique ID
            if (key) key.className = `key ${this.usedLetters[char]}`;  // update the key's color class
        });
    }

    // is game over decider
    checkGameStatus(guess) {
        if (guess === this.targetWord) {                                        // player guessed the correct word
            this.showMessage("YOU WON!");
            const winRow = this.guesses.length - 1;
            for (let j = 0; j < 5; j++) {
                const tile = document.getElementById(`tile-${winRow}-${j}`);
                tile.className = "tile correct win-flip"; // className adds cute flip animation 
            }
            this.endGame();
        } else if (this.guesses.length === 6) {                                 // player used all 6 guesses
            this.showMessage(`You lost ); Answer: ${this.targetWord}`);            // reveal the answer on loss
            this.endGame();
        }
    }

    // this displays a win/loss/error message in the #message div
    showMessage(msg) {
        document.getElementById("message").textContent = msg;  
    }

    // this locks the game and reveals the Play Again button
    endGame() {
        document.getElementById("check-btn").disabled = true;                      // disable Check Guess so no more guesses
        document.getElementById("restart-btn").style.display = "inline-block";     // show the Play Again button
    }
}

// window.onload - only runs after the full HTML page has loaded (Slide 118+) (Always do it this way)
window.onload = function() {
    const game = new WordleGame();  // create a new instance of the class using "new" keyword (Slide 258)
    game.init();                    // start the game: build board, build keyboard, fetch word

    // event handler for the Check Guess button - onclick assigned after DOM loads (Slide 118+)
    document.getElementById("check-btn").onclick = function() {
        const input = document.getElementById("guess-input");       // grab the text input element
        game.processGuess(input.value.toUpperCase());               // send guess in uppercase to processGuess()
        input.value = "";                                           // clear input field for the next turn
    };

    // event handler that resets on play button
    document.getElementById("restart-btn").onclick = function() {
        game.init(); // restarts game! (clears board/etc.)
    };
};