const isAdmin = (req, res, next) => {
    if (!req.user) {
        return res.status(401).json({ error: "Пользователь не авторизован" });
    }

    if (req.user.role !== 'admin') {
        return res.status(403).json({ error: "Доступ запрещен. Требуются права администратора." });
    }

    next();
};

module.exports = isAdmin;
