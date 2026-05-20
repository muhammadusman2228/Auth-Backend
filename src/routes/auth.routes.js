import {Router} from 'express'

import * as Controllers from '../controllers/auth.controller.js'
const router=Router()

router.post('/auth',Controllers.authController)



router.get('/get',Controllers.get)
router.get('/refresh-token',Controllers.refreshToken)
router.post('/login',Controllers.login)
router.get('/logout',Controllers.logout)
router.get('/logoutAll',Controllers.logoutAll)
export default router