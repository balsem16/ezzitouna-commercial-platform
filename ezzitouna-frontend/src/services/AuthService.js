const AuthService = {

    getToken() {
        return localStorage.getItem("token");
    },

    logout() {
        localStorage.removeItem("token");
    }

};

export default AuthService;