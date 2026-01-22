class FruitBattleArena {
    constructor() {
        this.board = [];
        this.rows = 8;
        this.cols = 8;
        this.moves = 20;
        this.damage = 0;
        this.level = 1;
        this.selectedGem = null;
        this.isProcessing = false;
        this.playerHp = 100;
        this.opponentHp = 100;
        this.maxHp = 100;
        this.battleItems = {
            hammer: 3,
            shuffle: 2,
            bomb: 1
        };
        this.activeItem = null;
        
        // Fruits instead of gems
        this.fruitTypes = ['🍎', '🍊', '🍋', '🍇', '🍓', '🍑'];
        
        this.initializeGame();
        this.attachEventListeners();
    }

    initializeGame() {
        this.createBoard();
        this.renderBoard();
        this.updateUI();
    }

    createBoard() {
        this.board = [];
        for (let row = 0; row < this.rows; row++) {
            this.board[row] = [];
            for (let col = 0; col < this.cols; col++) {
                let fruitType;
                do {
                    fruitType = Math.floor(Math.random() * this.fruitTypes.length);
                } while (this.wouldCreateMatch(row, col, fruitType));
                
                this.board[row][col] = fruitType;
            }
        }
    }

    wouldCreateMatch(row, col, fruitType) {
        // Check horizontal
        if (col >= 2) {
            if (this.board[row][col - 1] === fruitType && 
                this.board[row][col - 2] === fruitType) {
                return true;
            }
        }
        
        // Check vertical
        if (row >= 2) {
            if (this.board[row - 1] && this.board[row - 1][col] === fruitType && 
                this.board[row - 2] && this.board[row - 2][col] === fruitType) {
                return true;
            }
        }
        
        return false;
    }

    renderBoard() {
        const gameBoard = document.getElementById('gameBoard');
        gameBoard.innerHTML = '';

        for (let row = 0; row < this.rows; row++) {
            for (let col = 0; col < this.cols; col++) {
                const fruit = document.createElement('div');
                fruit.className = `gem gem-type-${this.board[row][col]}`;
                fruit.textContent = this.fruitTypes[this.board[row][col]];
                fruit.dataset.row = row;
                fruit.dataset.col = col;
                
                fruit.addEventListener('click', () => this.handleGemClick(row, col));
                
                gameBoard.appendChild(fruit);
            }
        }
    }

    handleGemClick(row, col) {
        if (this.isProcessing || this.moves <= 0) return;

        // Handle battle item usage
        if (this.activeItem) {
            this.useBattleItem(this.activeItem, row, col);
            return;
        }

        const clickedGem = document.querySelector(`[data-row="${row}"][data-col="${col}"]`);
        
        if (!this.selectedGem) {
            this.selectedGem = { row, col };
            clickedGem.classList.add('selected');
        } else {
            const prevGem = document.querySelector(`[data-row="${this.selectedGem.row}"][data-col="${this.selectedGem.col}"]`);
            prevGem.classList.remove('selected');

            if (this.isAdjacent(this.selectedGem, { row, col })) {
                this.swapGems(this.selectedGem, { row, col });
            }
            
            this.selectedGem = null;
        }
    }

    isAdjacent(gem1, gem2) {
        const rowDiff = Math.abs(gem1.row - gem2.row);
        const colDiff = Math.abs(gem1.col - gem2.col);
        
        return (rowDiff === 1 && colDiff === 0) || (rowDiff === 0 && colDiff === 1);
    }

    async swapGems(gem1, gem2) {
        this.isProcessing = true;
        
        // Swap in board array
        const temp = this.board[gem1.row][gem1.col];
        this.board[gem1.row][gem1.col] = this.board[gem2.row][gem2.col];
        this.board[gem2.row][gem2.col] = temp;
        
        // Animate swap
        this.renderBoard();
        
        await this.delay(300);
        
        // Check for matches
        const result = this.findMatches();
        
        if (result.matches.length > 0) {
            this.moves--;
            await this.processMatches(result.matches, result.bombs);
            
            // Check for more matches after falling gems
            await this.checkForCascadingMatches();
            
            // Calculate damage to opponent
            const damage = result.matches.length * 5 + result.bombs.length * 20;
            this.dealDamage(damage);
        } else {
            // Swap back if no matches
            const temp = this.board[gem1.row][gem1.col];
            this.board[gem1.row][gem1.col] = this.board[gem2.row][gem2.col];
            this.board[gem2.row][gem2.col] = temp;
            this.renderBoard();
        }
        
        this.isProcessing = false;
        
        if (this.moves <= 0) {
            this.gameOver();
        }
    }

    findMatches() {
        const matches = [];
        const bombs = [];
        
        // Check horizontal matches and create bombs
        for (let row = 0; row < this.rows; row++) {
            for (let col = 0; col < this.cols - 2; col++) {
                const fruitType = this.board[row][col];
                if (fruitType !== null) {
                    let matchLength = 1;
                    
                    while (col + matchLength < this.cols && 
                           this.board[row][col + matchLength] === fruitType) {
                        matchLength++;
                    }
                    
                    if (matchLength >= 3) {
                        for (let i = 0; i < matchLength; i++) {
                            if (!matches.find(m => m.row === row && m.col === col + i)) {
                                matches.push({ row, col: col + i });
                            }
                        }
                        
                        // Create bombs for 4+ matches
                        if (matchLength === 4) {
                            bombs.push({ row, col: col + 1, type: 'line' });
                        } else if (matchLength >= 5) {
                            bombs.push({ row, col: col + 2, type: 'super' });
                        }
                        
                        col += matchLength - 1;
                    }
                }
            }
        }
        
        // Check vertical matches and create bombs
        for (let col = 0; col < this.cols; col++) {
            for (let row = 0; row < this.rows - 2; row++) {
                const fruitType = this.board[row][col];
                if (fruitType !== null) {
                    let matchLength = 1;
                    
                    while (row + matchLength < this.rows && 
                           this.board[row + matchLength][col] === fruitType) {
                        matchLength++;
                    }
                    
                    if (matchLength >= 3) {
                        for (let i = 0; i < matchLength; i++) {
                            if (!matches.find(m => m.row === row + i && m.col === col)) {
                                matches.push({ row: row + i, col });
                            }
                        }
                        
                        // Create bombs for 4+ matches
                        if (matchLength === 4) {
                            bombs.push({ row: row + 1, col, type: 'line' });
                        } else if (matchLength >= 5) {
                            bombs.push({ row: row + 2, col, type: 'super' });
                        }
                        
                        row += matchLength - 1;
                    }
                }
            }
        }
        
        return { matches, bombs };
    }

    async processMatches(matches, bombs) {
        // Place bombs on the board
        bombs.forEach(bomb => {
            this.board[bomb.row][bomb.col] = bomb.type;
        });
        
        // Calculate damage
        const damage = matches.length * 5 + bombs.length * 20;
        this.damage += damage;
        
        // Animate matched fruits
        matches.forEach(match => {
            const fruit = document.querySelector(`[data-row="${match.row}"][data-col="${match.col}"]`);
            if (fruit) {
                fruit.classList.add('matched');
            }
        });
        
        await this.delay(800);
        
        // Remove matched fruits
        matches.forEach(match => {
            this.board[match.row][match.col] = null;
        });
        
        // Drop fruits down
        await this.dropFruits();
        
        // Fill empty spaces
        await this.fillBoard();
        
        this.renderBoard();
        this.updateUI();
    }

    async dropFruits() {
        for (let col = 0; col < this.cols; col++) {
            let emptyRow = this.rows - 1;
            
            for (let row = this.rows - 1; row >= 0; row--) {
                if (this.board[row][col] !== null) {
                    if (row !== emptyRow) {
                        this.board[emptyRow][col] = this.board[row][col];
                        this.board[row][col] = null;
                    }
                    emptyRow--;
                }
            }
        }
    }

    async fillBoard() {
        for (let col = 0; col < this.cols; col++) {
            for (let row = 0; row < this.rows; row++) {
                if (this.board[row][col] === null) {
                    this.board[row][col] = Math.floor(Math.random() * this.fruitTypes.length);
                }
            }
        }
    }

    async checkForCascadingMatches() {
        let result = this.findMatches();
        
        while (result.matches.length > 0) {
            await this.processMatches(result.matches, result.bombs);
            const damage = result.matches.length * 5 + result.bombs.length * 20;
            this.dealDamage(damage);
            result = this.findMatches();
        }
    }

    updateUI() {
        document.getElementById('moves').textContent = this.moves;
        document.getElementById('damage').textContent = this.damage;
        document.getElementById('level').textContent = this.level;
        document.getElementById('playerHpText').textContent = this.playerHp;
        document.getElementById('opponentHpText').textContent = this.opponentHp;
        document.getElementById('playerHp').style.width = (this.playerHp / this.maxHp * 100) + '%';
        document.getElementById('opponentHp').style.width = (this.opponentHp / this.maxHp * 100) + '%';
        
        // Update battle item counts
        Object.keys(this.battleItems).forEach(item => {
            const button = document.querySelector(`[data-item="${item}"] .item-count`);
            if (button) {
                button.textContent = this.battleItems[item];
                const parentButton = button.parentElement;
                parentButton.disabled = this.battleItems[item] <= 0;
            }
        });
    }

    useBattleItem(item, row, col) {
        if (this.battleItems[item] <= 0) return;
        
        this.battleItems[item]--;
        this.activeItem = null;
        
        switch(item) {
            case 'hammer':
                // Destroy single fruit
                this.board[row][col] = null;
                this.dealDamage(10);
                break;
            case 'shuffle':
                // Shuffle the board
                this.shuffleBoard();
                break;
            case 'bomb':
                // Clear 3x3 area
                for (let r = Math.max(0, row - 1); r <= Math.min(this.rows - 1, row + 1); r++) {
                    for (let c = Math.max(0, col - 1); c <= Math.min(this.cols - 1, col + 1); c++) {
                        this.board[r][c] = null;
                    }
                }
                this.dealDamage(30);
                break;
        }
        
        this.updateUI();
        this.renderBoard();
        
        // Process cascading after item use
        setTimeout(async () => {
            await this.dropFruits();
            await this.fillBoard();
            await this.checkForCascadingMatches();
        }, 300);
    }
    
    shuffleBoard() {
        const fruits = [];
        for (let row = 0; row < this.rows; row++) {
            for (let col = 0; col < this.cols; col++) {
                if (this.board[row][col] !== null && typeof this.board[row][col] !== 'string') {
                    fruits.push(this.board[row][col]);
                }
            }
        }
        
        // Shuffle fruits
        for (let i = fruits.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [fruits[i], fruits[j]] = [fruits[j], fruits[i]];
        }
        
        // Place fruits back
        let index = 0;
        for (let row = 0; row < this.rows; row++) {
            for (let col = 0; col < this.cols; col++) {
                if (this.board[row][col] !== null && typeof this.board[row][col] !== 'string') {
                    this.board[row][col] = fruits[index++];
                }
            }
        }
    }

    dealDamage(damage) {
        this.opponentHp = Math.max(0, this.opponentHp - damage);
        this.updateUI();
        
        // Show damage popup
        const opponent = document.querySelector('.opponent');
        const rect = opponent.getBoundingClientRect();
        const container = document.querySelector('.container');
        const containerRect = container.getBoundingClientRect();
        
        this.createDamagePopup(rect.left - containerRect.left + 40, rect.top - containerRect.top, damage);
        
        // Screen shake effect
        document.querySelector('.container').classList.add('shake');
        setTimeout(() => {
            document.querySelector('.container').classList.remove('shake');
        }, 500);
        
        if (this.opponentHp <= 0) {
            setTimeout(() => this.victory(), 1000);
        }
    }
    
    opponentTurn() {
        // Simple AI: random damage
        const damage = Math.floor(Math.random() * 15) + 5;
        this.playerHp = Math.max(0, this.playerHp - damage);
        this.updateUI();
        
        // Show damage popup
        const player = document.querySelector('.player');
        const rect = player.getBoundingClientRect();
        const container = document.querySelector('.container');
        const containerRect = container.getBoundingClientRect();
        
        this.createDamagePopup(rect.left - containerRect.left + 40, rect.top - containerRect.top, damage);
        
        if (this.playerHp <= 0) {
            setTimeout(() => this.defeat(), 1000);
        }
    }
    
    victory() {
        this.level++;
        this.opponentHp = 100 + (this.level - 1) * 20;
        this.moves = 20;
        this.updateUI();
        
        document.getElementById('gameOverTitle').textContent = 'Victory!';
        document.getElementById('gameOverMessage').innerHTML = `Level ${this.level - 1} Complete!<br>Total Damage: ${this.damage}`;
        document.getElementById('gameOver').style.display = 'block';
    }
    
    defeat() {
        document.getElementById('gameOverTitle').textContent = 'Defeated!';
        document.getElementById('gameOverMessage').innerHTML = `You reached Level ${this.level}<br>Total Damage: ${this.damage}`;
        document.getElementById('gameOver').style.display = 'block';
    }

    newGame() {
        this.moves = 20;
        this.damage = 0;
        this.level = 1;
        this.playerHp = 100;
        this.opponentHp = 100;
        this.selectedGem = null;
        this.isProcessing = false;
        this.activeItem = null;
        this.battleItems = {
            hammer: 3,
            shuffle: 2,
            bomb: 1
        };
        document.getElementById('gameOver').style.display = 'none';
        this.initializeGame();
    }

    attachEventListeners() {
        document.getElementById('newGameBtn').addEventListener('click', () => this.newGame());
        document.getElementById('restartBtn').addEventListener('click', () => this.newGame());
        document.getElementById('hintBtn').addEventListener('click', () => this.showHint());
        
        // Battle item listeners
        document.querySelectorAll('.battle-item').forEach(button => {
            button.addEventListener('click', (e) => {
                const item = e.currentTarget.dataset.item;
                if (this.battleItems[item] > 0) {
                    // Toggle active item
                    if (this.activeItem === item) {
                        this.activeItem = null;
                        e.currentTarget.classList.remove('active');
                    } else {
                        // Remove active class from all items
                        document.querySelectorAll('.battle-item').forEach(btn => {
                            btn.classList.remove('active');
                        });
                        this.activeItem = item;
                        e.currentTarget.classList.add('active');
                    }
                }
            });
        });
    }

    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
    
    createExplosion(x, y) {
        const gameBoard = document.getElementById('gameBoard');
        const explosion = document.createElement('div');
        explosion.className = 'explosion';
        explosion.style.left = (x - 50) + 'px';
        explosion.style.top = (y - 50) + 'px';
        gameBoard.appendChild(explosion);
        
        setTimeout(() => {
            explosion.remove();
        }, 600);
    }
    
    createLightning(x, y) {
        const gameBoard = document.getElementById('gameBoard');
        
        // Create horizontal lightning
        const hLightning = document.createElement('div');
        hLightning.className = 'lightning';
        hLightning.style.left = '0px';
        hLightning.style.top = y + 'px';
        hLightning.style.width = '480px';
        hLightning.style.height = '4px';
        gameBoard.appendChild(hLightning);
        
        // Create vertical lightning
        const vLightning = document.createElement('div');
        vLightning.className = 'lightning';
        vLightning.style.left = x + 'px';
        vLightning.style.top = '0px';
        vLightning.style.width = '4px';
        vLightning.style.height = '480px';
        gameBoard.appendChild(vLightning);
        
        setTimeout(() => {
            hLightning.remove();
            vLightning.remove();
        }, 300);
    }
    
    createDamagePopup(x, y, damage) {
        const gameBoard = document.getElementById('gameBoard');
        const popup = document.createElement('div');
        popup.className = 'damage-popup';
        popup.textContent = `-${damage}`;
        popup.style.left = x + 'px';
        popup.style.top = y + 'px';
        gameBoard.appendChild(popup);
        
        setTimeout(() => {
            popup.remove();
        }, 1500);
    }
}

// Start the game when the page loads
document.addEventListener('DOMContentLoaded', () => {
    new FruitBattleArena();
});
