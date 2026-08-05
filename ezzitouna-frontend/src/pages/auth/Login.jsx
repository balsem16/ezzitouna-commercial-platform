import {useState} from "react";
import {useNavigate} from "react-router-dom";
import api from "../../api/axios";
import "./Login.css";

import {
FaEnvelope,
FaLock,
FaEye,
FaEyeSlash
} from "react-icons/fa";


function Login(){

const navigate = useNavigate();

const [email,setEmail]=useState("");
const [password,setPassword]=useState("");

const [show,setShow]=useState(false);
const [loading,setLoading]=useState(false);
const [error,setError]=useState("");



const handleLogin=async(e)=>{

e.preventDefault();

setLoading(true);
setError("");

try{


const response =
await api.post("/auth/login",
{
email,
password
});


localStorage.setItem(
"token",
response.data.data
);


navigate("/dashboard");


}
catch(err){

setError(
err.response?.data?.message ||
"Invalid credentials"
);


}
finally{

setLoading(false);

}


};



return(

<div className="login-page">


<div className="login-card">


<div className="logo-circle">

EC

</div>


<h2 className="text-center mt-3">

Admin Login

</h2>



{
error &&
<div className="alert alert-danger">

{error}

</div>
}



<form onSubmit={handleLogin}>


<div className="input-box">

<FaEnvelope/>

<input
type="email"
placeholder="Email"
value={email}
onChange={
e=>setEmail(e.target.value)
}
/>


</div>



<div className="input-box">


<FaLock/>


<input

type={
show?
"text":
"password"
}

placeholder="Password"

value={password}

onChange={
e=>setPassword(e.target.value)
}

/>


{
show?
<FaEyeSlash
onClick={()=>setShow(false)}
/>
:
<FaEye
onClick={()=>setShow(true)}
/>

}



</div>



<button
disabled={loading}
className="login-btn"
>


{
loading?
"Loading..."
:
"Login"
}


</button>



</form>


</div>


</div>


)


}


export default Login;