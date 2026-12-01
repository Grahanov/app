import 'dotenv/config'
import app from './src/app.js'

const PORT = process.env.PORT || 3004

app.listen(PORT, () => console.log(`RacePack Service running on port ${PORT}`))
