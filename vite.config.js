import { defineConfig } from 'vite'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'

// En local, sert les fonctions du dossier api/ (sur Vercel, elles tournent toutes seules).
// Par défaut rien n'est envoyé (ni e-mail, ni Supabase) : NFC_DRY_RUN=0 pour un vrai essai.
const apiLocale = () => ({
  name: 'api-locale',
  configureServer(server) {
    if (process.env.NFC_DRY_RUN === undefined) process.env.NFC_DRY_RUN = '1'
    server.middlewares.use(async (req, res, next) => {
      const m = req.url && req.url.match(/^\/api\/(commande|question)\/?(\?.*)?$/)
      if (!m) return next()
      let brut = ''
      for await (const morceau of req) brut += morceau
      req.body = brut
      res.status = (code) => { res.statusCode = code; return res }
      res.json = (data) => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(data)) }
      try {
        const mod = await server.ssrLoadModule(`/api/${m[1]}.js`)
        await mod.default(req, res)
      } catch (e) {
        console.error(e)
        res.statusCode = 500
        res.end(JSON.stringify({ erreur: 'Erreur du serveur local.' }))
      }
    })
  },
})

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    babel({ presets: [reactCompilerPreset()] }),
    apiLocale(),
  ],
})
