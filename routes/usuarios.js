const express= require('express');
const router=express.Router();
const bcrypt= require('bcrypt');
const bd= require('../conexao');

//rota de login
router.get('/login', (req, res) => {
    res.render('login', {
        mensagem: '',
        layout: false
    });
});


router.post('/login', async (req, res) => {
    const { usuario, senha } = req.body;

    try {
        const resultado = await bd.query(
            'SELECT * FROM usuarios WHERE usuario = $1',
            [usuario]
        );

        const usuarioSel = resultado.rows[0];

        if (usuarioSel && bcrypt.compareSync(senha, usuarioSel.senha)) {

            // Salvar o usuário na sessão
            req.session.user = {
                id_usuario: usuarioSel.id_usuario,
                nome: usuarioSel.nome,
                usuario: usuarioSel.usuario
            };

            // Redirecionar para o painel
            res.redirect('/painel');

        } else {
            res.status(401).render('login', {
                mensagem: 'Usuário ou senha inválidos.',
                layout: false
            });
        }

    } catch (err) {
        console.error(err);
        res.status(500).send('Erro no servidor');
    }
});


router.get('/novo_usuario', (req, res) => {
    res.render('novo_usuario', {
        mensagem: '',
        layout: false
    });
});

router.post('/cadastro', async(req,res)=>{
    const {usuario, nome, senha}=req.body;
    //criptografar a senha antes de salvar o usuario
    const saltRouds=10;
    const senhaCripto = await bcrypt.hash(senha, saltRouds);
    try{
//inserir o novo usuario
    await bd.query('INSERT INTO usuarios(usuario, nome, senha) VALUES($1, $2, $3)', [usuario, nome, senhaCripto]);
    res.render('login', {
        mensagem: 'Usuario criado com sucesso!',
        layout: false
    });

    }catch(err){
        console.log(err);
        res.status(500).send('Erro ao cadastrar o usuário');
    }
});

//rota para listar usuarios
router.get('/listar', async(req, res)=>{
    try{
        const mensagem = req.query.mensagem;
        
        const resultado= await bd.query('SELECT id_usuario, nome, usuario FROM usuarios');
        res.render('usuario',{
            usuarios:resultado.rows,
            mensagem: mensagem
        });
    }catch(err){
        res.status(500).send('Erro no servidor na rota de listar usuários.')
    }
});
// rota para pesquisar
router.post('/pesquisar', async(req,res) =>{
    try{
         const { pesquisa } = req.body;
         const resultado = await bd.query(
            'SELECT id_usuario, nome, usuario FROM usuarios WHERE nome ILIKE $1', [`%${pesquisa}%`]
         );
         res.render('usuario', {
            usuarios: resultado.rows,
            mensagem:""
         });
    }catch(err){
        res.status(500).send('Erro no servidor ao listar usuarios');
    }
});

//rota para abrir a pagina de alterações 
router.get('/alterar/:id_usuario', async (req, res) => {
const { id_usuario } = req.params;
try {
// Consulta o usuario pelo ID para exibir seus dados na página de alteração
const resultado = await bd.query('SELECT id_usuario, nome, usuario FROM usuarios WHERE id_usuario = $1', [id_usuario]);

// Verifica se o usuario foi encontrado
if (resultado.rows.length > 0) {
res.render('alterar_usuario', { usuario: resultado.rows[0] });
} else {
res.status(404).send('Usuario não encontrado');
}
} catch (err) {
console.error(err);
res.status(500).send('Erro ao abrir a página de alteração');
}
});

router.post('/alterar/:id_usuario', async (req, res) => {
const { id_usuario } = req.params;
const { nome, usuario, senha } = req.body;
try {
if (senha) {
// Criptografar a senha antes de salvar no banco de dados

const saltRounds = 10; // Número de rodadas de hash

const senhaCripto = await bcrypt.hash(senha, saltRounds);

// Atualiza o usuario com o novo nome
await bd.query('UPDATE usuarios SET nome = $1, usuario = $2, senha = $3 WHERE id_usuario = $4', [nome, usuario, senhaCripto, id_usuario]);
} else {
// Se deixou em branco, mantém a senha atual
await bd.query('UPDATE usuarios SET nome = $1, usuario = $2 WHERE id_usuario = $3',[nome, usuario, id_usuario]);
}
// Busca todos os usuários para exibir a lista atualizada

const resultado = await bd.query('SELECT id_usuario, nome, usuario FROM usuarios');

const mensagem = 'Usuário alterado com sucesso!';
res.redirect(`/usuarios/listar?mensagem=${mensagem}`);
} catch (err) {
        console.error(err);
        res.status(500).send('Erro ao alterar usuários');
    }
});


//rota de excluir usuario
router.post('/excluir/:id_usuario', async (req,res)=>{
    const{id_usuario}= req.params;
    try{
        await bd.query('DELETE FROM usuarios WHERE id_usuario=$1',[id_usuario]);

        const mensagem= 'Usuario excluído com sucesso!';
        res.redirect(`/usuarios/listar?mensagem=${mensagem}`);
    }catch (err){
        console.error('Erro ao excluir o usuario: ',err);
        res.status(500).send('Erro no servidor ao excluir usuario.')
    }
});

// Rota para sair do sistema
router.get('/logout', (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            console.error(err);
            return res.status(500).send('Erro ao sair do sistema');
        }

        res.redirect('/');
    });
});


module.exports = router;