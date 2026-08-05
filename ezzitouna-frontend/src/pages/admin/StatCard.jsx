import {
FaBox,
FaUsers,
FaShoppingCart,
FaMoneyBill
} from "react-icons/fa";


function StatCard({title,value,type}){


const icons={

products:<FaBox/>,

users:<FaUsers/>,

orders:<FaShoppingCart/>,

revenue:<FaMoneyBill/>

};



return(

<div className="stat-card">


<div className="stat-icon">

{icons[type]}

</div>


<div>

<h6>

{title}

</h6>


<h2>

{value}

</h2>


</div>


</div>


)


}


export default StatCard;