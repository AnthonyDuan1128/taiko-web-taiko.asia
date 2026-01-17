class LeaderboardUI {
    constructor(songSelect) {
        this.songSelect = songSelect
        this.canvasCache = new CanvasCache()
        this.nameplateCache = new CanvasCache()
        this.visible = false
        this.loading = false
        this.leaderboardData = []
        this.userRank = null
        this.scroll = 0
        this.maxScroll = 0
        this.songId = null
        this.difficulty = null
        this.font = strings.font
        this.numbersFont = "TnT, Meiryo, sans-serif"

        // UI Constants
        this.width = 800
        this.height = 500
        this.itemHeight = 60
        this.headerHeight = 80
        this.padding = 20

        this.closeBtn = {
            x: 0, y: 0, w: 60, h: 60
        }
    }

    show(songId, difficulty) {
        this.visible = true
        this.loading = true
        this.songId = songId
        this.difficulty = difficulty
        this.leaderboardData = []
        this.userRank = null
        this.scroll = 0

        this.fetchData(songId, difficulty)
    }

    hide() {
        this.visible = false
        this.songSelect.leaderboardActive = false
    }

    fetchData(songId, difficulty) {
        loader.ajax(gameConfig.basedir + `api/leaderboard/get?song_id=${songId}&difficulty=${difficulty}`).then(response => {
            const data = JSON.parse(response)
            if (data.status === 'ok') {
                this.leaderboardData = data.leaderboard
                this.userRank = data.userRank
                this.loading = false

                // Calculate max scroll
                const totalHeight = this.leaderboardData.length * this.itemHeight
                const viewHeight = this.height - this.headerHeight - this.padding * 2
                this.maxScroll = Math.max(0, totalHeight - viewHeight)
            }
        }).catch(e => {
            console.error("Leaderboard fetch error:", e)
            this.loading = false
        })
    }

    draw(ctx, winW, winH, pixelRatio) {
        if (!this.visible) return

        const x = (winW - this.width) / 2
        const y = (winH - this.height) / 2

        // Draw Overlay
        ctx.fillStyle = "rgba(0, 0, 0, 0.7)"
        ctx.fillRect(0, 0, winW, winH)

        // Draw Window
        this.songSelect.draw.roundedRect({
            ctx: ctx,
            x: x,
            y: y,
            w: this.width,
            h: this.height,
            radius: 20
        })
        ctx.fillStyle = "#fff"
        ctx.fill()

        // Header
        ctx.fillStyle = "#ff6600"
        ctx.beginPath()
        ctx.moveTo(x + 20, y)
        ctx.lineTo(x + this.width - 20, y)
        ctx.quadraticCurveTo(x + this.width, y, x + this.width, y + 20)
        ctx.lineTo(x + this.width, y + this.headerHeight)
        ctx.lineTo(x, y + this.headerHeight)
        ctx.lineTo(x, y + 20)
        ctx.quadraticCurveTo(x, y, x + 20, y)
        ctx.fill()

        // Title
        const diffText = strings[this.difficulty === "ura" ? "oni" : this.difficulty]
        const titleText = strings.leaderboardTitle.replace("%s", diffText)

        this.songSelect.draw.layeredText({
            ctx: ctx,
            text: titleText,
            fontSize: 40,
            fontFamily: this.font,
            x: x + this.width / 2,
            y: y + 54,
            align: "center",
            width: this.width - 100
        }, [
            { outline: "#fff", letterBorder: 2 },
            { fill: "#000" }
        ])

        // Close Button
        this.closeBtn.x = x + this.width - 50
        this.closeBtn.y = y - 10
        ctx.fillStyle = "#ff0000"
        ctx.beginPath()
        ctx.arc(this.closeBtn.x, this.closeBtn.y, 20, 0, Math.PI * 2)
        ctx.fill()
        ctx.strokeStyle = "#fff"
        ctx.lineWidth = 3
        ctx.stroke()
        ctx.fillStyle = "#fff"
        ctx.font = "bold 24px Arial"
        ctx.textAlign = "center"
        ctx.textBaseline = "middle"
        ctx.fillText("X", this.closeBtn.x, this.closeBtn.y)

        // Content Area
        const contentX = x + this.padding
        const contentY = y + this.headerHeight + this.padding
        const contentW = this.width - this.padding * 2
        const contentH = this.height - this.headerHeight - this.padding * 2

        ctx.save()
        ctx.beginPath()
        ctx.rect(contentX, contentY, contentW, contentH)
        ctx.clip()

        if (this.loading) {
            ctx.fillStyle = "#000"
            ctx.font = `30px ${this.font}`
            ctx.textAlign = "center"
            ctx.fillText(strings.loadingLeaderboard, x + this.width / 2, y + this.height / 2)
        } else if (this.leaderboardData.length === 0) {
            ctx.fillStyle = "#666"
            ctx.font = `30px ${this.font}`
            ctx.textAlign = "center"
            ctx.fillText(strings.noScores, x + this.width / 2, y + this.height / 2)
        } else {
            // Draw List
            let currentY = contentY - this.scroll

            // Header Row
            /*
            ctx.fillStyle = "#eee"
            ctx.fillRect(contentX, contentY, contentW, 40)
            ctx.fillStyle = "#000"
            ctx.font = `bold 20px ${this.font}`
            ctx.textAlign = "left"
            ctx.fillText(strings.rank, contentX + 20, contentY + 28)
            ctx.fillText(strings.playerName, contentX + 100, contentY + 28)
            ctx.textAlign = "right"
            ctx.fillText(strings.score, contentX + contentW - 20, contentY + 28)
            currentY += 40
            */

            this.leaderboardData.forEach((entry, index) => {
                if (currentY + this.itemHeight < contentY) {
                    currentY += this.itemHeight
                    return
                }
                if (currentY > contentY + contentH) return

                const isUser = this.userRank && this.userRank.entry.username === entry.username

                // Background
                if (index % 2 === 0) {
                    ctx.fillStyle = isUser ? "#fff8e1" : "#f9f9f9"
                } else {
                    ctx.fillStyle = isUser ? "#fff3cd" : "#fff"
                }
                ctx.fillRect(contentX, currentY, contentW, this.itemHeight)

                // Rank
                const rank = index + 1
                let rankColor = "#000"
                if (rank === 1) rankColor = "#ffd700"
                else if (rank === 2) rankColor = "#c0c0c0"
                else if (rank === 3) rankColor = "#cd7f32"

                if (rank <= 3) {
                    ctx.fillStyle = rankColor
                    ctx.beginPath()
                    ctx.arc(contentX + 40, currentY + this.itemHeight / 2, 18, 0, Math.PI * 2)
                    ctx.fill()
                    ctx.fillStyle = "#fff"
                    ctx.font = "bold 20px Arial"
                    ctx.textAlign = "center"
                    ctx.textBaseline = "middle"
                    ctx.fillText(rank, contentX + 40, currentY + this.itemHeight / 2)
                } else {
                    ctx.fillStyle = "#000"
                    ctx.font = "20px Arial"
                    ctx.textAlign = "center"
                    ctx.textBaseline = "middle"
                    ctx.fillText(rank, contentX + 40, currentY + this.itemHeight / 2)
                }

                // Name
                ctx.fillStyle = "#000"
                ctx.font = `24px ${this.font}`
                ctx.textAlign = "left"
                ctx.fillText(entry.display_name, contentX + 90, currentY + this.itemHeight / 2)

                // Score
                ctx.font = `bold 28px ${this.numbersFont}`
                ctx.textAlign = "right"
                ctx.fillStyle = "#ff4500"
                ctx.fillText(entry.score.toLocaleString(), contentX + contentW - 20, currentY + this.itemHeight / 2 + 2)

                // Max Combo (small)
                ctx.font = `16px ${this.font}`
                ctx.fillStyle = "#666"
                ctx.fillText(`${strings.maxCombo}: ${entry.maxCombo}`, contentX + contentW - 180, currentY + this.itemHeight / 2 + 5)

                currentY += this.itemHeight
            })
        }
        ctx.restore()

        // Draw User Rank at Bottom if exists
        if (this.userRank) {
            const footerY = y + this.height - 50
            ctx.fillStyle = "#333"
            ctx.fillRect(x, footerY, this.width, 50)

            ctx.fillStyle = "#fff"
            ctx.font = `20px ${this.font}`
            ctx.textAlign = "left"
            ctx.textBaseline = "middle"

            const rankText = strings.yourRank.replace("%s", this.userRank.rank)
            ctx.fillText(rankText, x + 20, footerY + 25)

            ctx.textAlign = "right"
            ctx.font = `bold 24px ${this.numbersFont}`
            ctx.fillText(this.userRank.entry.score.toLocaleString(), x + this.width - 20, footerY + 25)
        }
    }

    mouseMove(x, y) {
        // Handle hover if needed
    }

    mouseDown(x, y) {
        if (!this.visible) return false

        // Check Close Button
        const dx = x - this.closeBtn.x
        const dy = y - this.closeBtn.y
        if (dx * dx + dy * dy < 20 * 20) {
            this.hide()
            assets.sounds["se_cancel"].play()
            return true
        }

        // Check window click (consume event)
        // Adjust coordinates
        const winX = (innerWidth * (window.devicePixelRatio || 1) - this.width) / 2
        /* Note: simple check logic here, might need more precise logic mapping similar to mouseWheel */

        return true
    }

    wheel(delta) {
        if (!this.visible) return

        this.scroll += delta * 50
        this.scroll = Math.max(0, Math.min(this.scroll, this.maxScroll))
    }
}
