
const express = require('express');
const session = require('express-session');
const PgStore = require('connect-pg-simple')(session);
const bd = require('./conexao');
require('dotenv').config();

const rota_usuario = require('./routes/usuarios');
const rota_categoria = require('./routes/categorias');
const rota_produto = require('./routes/produtos');
const rota_movimentacao = require('./routes/movimentacoes');
const rota_painel = require('./routes/painel');
const expressLayouts = require('express-ejs-layouts');

const app = express();
const port = 3000;

// Configurações
app.use(expressLayouts);
app.set('layout', 'layouts/principal');
app.set('view engine', 'ejs');
app.use(express.static('public'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.set('trust proxy', 1);
app.use(session({
store: new PgStore({ pool: bd, tableName: 'session',
pruneSessionInterval: false }),
secret: process.env.SESSION_KEY,
resave: false,
saveUninitialized: false,
cookie: {
maxAge: 900000,
httpOnly: true,
sameSite: 'lax',
secure: process.env.VERCEL === '1'
}
}));
app.use((req, res, next) =&gt; {
res.locals.usuarioLogado = req.session.user || null;
next();
});

// SESSÃO - precisa vir antes das rotas
app.use(session({
    secret: process.env.SESSION_KEY,
    resave: false,
    saveUninitialized: false,
    cookie: {
        maxAge: 900000,
        httpOnly: true
    }
}));

// Verifica se o usuário está logado
function verificarLogin(req, res, next) {
    if (req.session.user) {
        return next();
    }

    res.redirect('/usuarios/login');
}

// Rotas públicas de usuário (login e cadastro)
app.use('/usuarios', rota_usuario);

// Rotas protegidas
app.use('/categorias', verificarLogin, rota_categoria);
app.use('/produtos', verificarLogin, rota_produto);
app.use('/movimentacoes', verificarLogin, rota_movimentacao);
app.use('/painel', verificarLogin, rota_painel);

// Página inicial
app.get('/', (req, res) => {
    if (req.session.user) {
        return res.redirect('/painel');
    }

    res.render('index', {
        mensagem: 'Bem-vindo ao ESTOK!',
        layout: false
    });
});

// Logout
app.get('/logout', (req, res) => {
    req.session.destroy(err => {
        if (err) {
            return res.send('Erro ao encerrar a sessão.');
        }

        res.clearCookie('connect.sid');
        res.redirect('/usuarios/login');
    });
});



// app.listen(port, () => {
//     console.log(`Servidor executando em: http://localhost:${port}`);
// });
app.listen(port, () => {
if (!process.env.VERCEL) {
console.log(`Servidor executando em: http://localhost:${port}` );
});
}

module.exports = app;
