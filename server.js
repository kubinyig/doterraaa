require('dotenv').config()
const express = require("express")
const apiRouter = express.Router()
const session = require('express-session')
const cookieParser = require('cookie-parser')
const JWT = require('jsonwebtoken')
const dbHandler = require("./dbHandler")
const fs = require('fs')
const path = require('path')
const bcrypt = require('bcrypt')
const cors = require('cors')
const saltRounds = 10

const server = express()
const allowedOrigins = ["http://egeszsegesilloolajok.hu", "http://141.227.148.255:3000"];
server.use(express.static('public'))
server.set('trust proxy', 1);
server.use(cors({
    origin: true,
    credentials: true
}));
server.use(session({
    secret: 'Funct_Mrmedic110}',
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        secure: false,
        sameSite: 'lax',
        maxAge: 24 * 60 * 60 * 1000
    }
}));
const PORT = process.env.PORT || 3000

const secretKey = process.env.SECRETKEY || process.env.secretKey

// --- Middleware Setup ---
server.use(cookieParser())
server.use(express.json())
server.use(express.urlencoded({ extended: true })) // Handles URL-encoded data from forms/clients

const Auth = () => {
    return (req, res, next) => {
        const token = req.cookies.token

        if (!token) {
            return res.status(401).json({ message: 'Authentication required' })
        }

        try {
            const decodedToken = JWT.verify(token, secretKey)
            req.uid = decodedToken.uid
            req.role = decodedToken.role
            next()
        } catch (e) {
            console.error("JWT Error:", e.message)
            return res.status(401).json({ message: 'Token invalid or expired' })
        }
    }
}

server.get('/check-auth', async (req, res) => {
    try {
        const token = req.cookies?.token;
        if (!token) {
            return res.status(200).json({ loggedIn: false, role: 'visitor', isSubscribed: false });
        }

        const decoded = JWT.verify(token, secretKey);
        const userEmail = decoded.email;
        let isSubscribed = false;

        if (userEmail && dbHandler.EmailRequests) {
            const subscription = await dbHandler.EmailRequests.findOne({ where: { email: userEmail } });
            isSubscribed = !!subscription;
        }

        return res.status(200).json({
            loggedIn: true,
            name: decoded.name || '',
            email: userEmail,
            role: decoded.role || 'visitor',
            isSubscribed: isSubscribed
        });
    } catch (error) {
        return res.status(200).json({ loggedIn: false, role: 'visitor', isSubscribed: false });
    }
});

server.get('/users', Auth(), async (req, res) => {
    if (req.role === "admin") {
        const users = await dbHandler.Users.findAll({
            order: [['role', 'ASC']]
        });
        return res.status(200).json(users);
    }
    return res.status(403).json({ message: "Nincs jogosultságod!" });
});

server.put('/users/:id', Auth(), async (req, res) => {
    try {
        const { id } = req.params;
        const { name, email, role } = req.body;

        await dbHandler.Users.update(
            { name, email, role },
            { where: { id } }
        );

        return res.status(200).json({ message: "Sikeres frissítés!" });
    } catch (err) {
        return res.status(500).json({ message: "Szerver hiba." });
    }
});

server.delete('/users/:id', Auth(), async (req, res) => {
    try {
        await dbHandler.Users.destroy({ where: { id: req.params.id } });
        return res.status(200).json({ message: "Sikeres törlés!" });
    } catch (err) {
        console.log(err.message);
        return res.status(500).json({ message: "Szerver hiba a törlés során." });
    }
});

server.post('/emailrequests', async (req, res) => {
    try {
        const { name, email } = req.body;

        if (!name || !email) {
            return res.status(400).json({ message: "Név és email megadása kötelező!" });
        }

        const newRequest = await dbHandler.EmailRequests.create({
            name: name,
            email: email
        });

        return res.status(201).json({
            message: "Sikeres feliratkozás!",
            data: newRequest
        });
    } catch (error) {
        console.error("Hiba a hírlevél feliratkozás során:", error);

        if (error.name === 'SequelizeUniqueConstraintError') {
            return res.status(400).json({ message: "Ezzel az email címmel már feliratkoztak!" });
        }

        return res.status(500).json({ message: "Szerver hiba történt a mentés során." });
    }
});

server.get('/emailrequests', Auth(), async (req, res) => {
    if (req.role === "admin") {
        const requests = await dbHandler.EmailRequests.findAll({
            order: [['name', 'ASC']]
        });
        return res.status(200).json(requests);
    }
    return res.status(403).json({ message: "Nincs jogosultságod!" });
});

server.delete('/emailrequests/:id', Auth(), async (req, res) => {
    try {
        const { id } = req.params;
        const deletedCount = await dbHandler.EmailRequests.destroy({
            where: { id: id }
        });

        if (deletedCount === 0) {
            return res.status(404).json({ message: "A feliratkozó nem található." });
        }

        return res.status(200).json({ message: "Feliratkozó sikeresen törölve!" });
    } catch (error) {
        console.error("Hiba a feliratkozás törlésekor:", error);
        return res.status(500).json({ message: "Szerver hiba történt a törlés során." });
    }
});

server.get('/edudata', async (req, res) => {
    try {
        const directoryPath = path.resolve(__dirname, 'edupages');
        const files = fs.readdirSync(directoryPath)
            .filter(file =>
                file.toLowerCase().endsWith('.html') &&
                file.toLowerCase() !== 'itovi.html'
            ); const filesData = [];

        for (const file of files) {
            const content = await fs.readFileSync(path.join(directoryPath, file), 'utf8');
            filesData.push({
                name: file,
                html: content
            });
        }

        res.json(filesData);
    } catch (err) {
        console.error("Server Error:", err);
        res.status(500).json({ error: 'Unable to read files' });
    }
});
server.get('/itovidata', async (req, res) => {
    console.log('HIT /itovidata');
    try {
        const itoviFilePath = path.resolve(__dirname, 'edupages', 'itovi.html');
        const content = await fs.readFile(itoviFilePath, 'utf8');

        res.json({
            name: 'itovi.html',
            html: content
        });
    } catch (err) {
        console.error("Server Error:", err);
        res.status(500).json({ error: 'Unable to read iTOVi file' });
    }
});
server.post('/login', async (req, res) => {
    try {
        const oneuser = await dbHandler.Users.findOne({
            where: { email: req.body.email }
        })

        if (!oneuser) {
            return res.status(404).json({ message: "No such user exists" })
        }
        const isMatch = await bcrypt.compare(req.body.password, oneuser.password);
        if (!isMatch) return res.status(401).json({ message: 'invalid password' })

        const token = JWT.sign(
            {
                uid: oneuser.id,
                email: oneuser.email,
                role: oneuser.role,
                name: oneuser.name
            },
            secretKey,
            { expiresIn: "6h" }
        )

        res.cookie('token', token, {
            httpOnly: true,
            secure: false,
            sameSite: 'lax',
            maxAge: 24 * 60 * 60 * 1000
        })

        return res.status(200).json({
            message: "Success",
            role: oneuser.role
        })
    } catch (e) {
        console.error(e)
        return res.status(500).json({ message: 'Internal server error' })
    }
})

server.post("/register", async (req, res) => {
    try {
        const existingUser = await dbHandler.Users.findOne({ where: { email: req.body.email } })
        if (existingUser) {
            return res.status(400).json({ message: "Such a user already exists" })
        }
        const hashedPassword = await bcrypt.hash(req.body.password, saltRounds);
        const newUser = await dbHandler.Users.create({
            name: req.body.name,
            email: req.body.email,
            phone: req.body.phone,
            password: hashedPassword,
            role: 'visitor'
        })

        const token = JWT.sign(
            { uid: newUser.id, role: newUser.role, email: newUser.email, name: newUser.name },
            secretKey,
            { expiresIn: "6h" }
        )

        res.cookie('token', token, {
            httpOnly: true,
            secure: false,
            sameSite: 'lax',
            maxAge: 24 * 60 * 60 * 1000
        })

        return res.status(201).json({ message: "Success", role: newUser.role })
    } catch (e) {
        console.error(e)
        return res.status(500).json({ message: "Error during registration" })
    }
})

server.post('/logout', (req, res) => {
    res.clearCookie('token', {
        httpOnly: true,
        secure: false,
        sameSite: 'lax'
    });
    return res.status(200).json({ message: "Logged out successfully" });
});

server.post('/change-password', Auth(), async (req, res) => {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
        return res.status(400).json({ message: "Minden mező kitöltése kötelező!" });
    }

    if (newPassword.length < 8) {
        return res.status(400).json({ message: "Az új jelszónak legalább 8 karakternek kell lennie!" });
    }

    try {
        const userId = req.uid;
        const user = await dbHandler.Users.findByPk(userId);

        if (!user) {
            return res.status(404).json({ message: "Felhasználó nem található!" });
        }

        const isMatch = await bcrypt.compare(currentPassword, user.password);
        if (!isMatch) {
            return res.status(400).json({ message: "A jelenlegi jelszó hibás!" });
        }

        const newHashedPassword = await bcrypt.hash(newPassword, saltRounds);
        await user.update({ password: newHashedPassword });

        return res.status(200).json({ message: "Jelszó sikeresen módosítva!" });
    } catch (error) {
        console.error("Password change error:", error);
        return res.status(500).json({ message: "Szerver hiba történt a módosítás során!" });
    }
});
server.use('/', apiRouter)
server.use('/admin', express.static(path.join(__dirname, 'public', 'admin')));
server.use(express.static("public"))
server.use('/edupages', express.static(path.join(__dirname, 'edupages')));

server.listen(PORT, () => console.log(`Server running on port ${PORT}`))