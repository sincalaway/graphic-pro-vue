import { createApp } from 'vue'
import App from './App.vue'
import './assets/main.css'
// 仅引入实际用到的 Solid 图标字体（原先 all.min.css 会额外打包 brands/regular/v4 字体约 450KB）
import '@fortawesome/fontawesome-free/css/fontawesome.min.css'
import '@fortawesome/fontawesome-free/css/solid.min.css'

createApp(App).mount('#app')
