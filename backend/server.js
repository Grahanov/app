import 'dotenv/config'
import app from './src/app.js'

const PORT = process.env.PORT || 5001

app.listen(PORT, () => {
  console.log(`🚀 REMS Unified Backend running on port ${PORT}`)
  console.log(`📡 Health Check: http://localhost:${PORT}/health`)
})
