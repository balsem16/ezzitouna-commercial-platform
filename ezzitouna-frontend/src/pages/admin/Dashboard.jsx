import { useEffect, useState } from "react";
import api from "../../api/axios";
import {
    FaBox,
    FaTags,
    FaShoppingCart,
    FaUsers,
    FaClock,
    FaMoneyBill
} from "react-icons/fa";

import "./Dashboard.css";


function Dashboard(){


const [stats,setStats]=useState({

products:0,
categories:0,
orders:0,
users:0,
pendingOrders:0,
revenue:0,
bestSellingProducts:[],
lowStockProducts:[]

});




useEffect(()=>{

loadDashboard();

},[]);




const loadDashboard=async()=>{

try{

const response=
await api.get("/dashboard/stats");


setStats(response.data);


}catch(error){

console.log(error);

}

};





const cards=[

{
title:"Produits",
value:stats.products,
icon:<FaBox/>
},

{
title:"Catégories",
value:stats.categories,
icon:<FaTags/>
},

{
title:"Commandes",
value:stats.orders,
icon:<FaShoppingCart/>
},

{
title:"Clients",
value:stats.users,
icon:<FaUsers/>
},

{
title:"En attente",
value:stats.pendingOrders,
icon:<FaClock/>
},

{
title:"Revenue",
value:Number(stats.revenue).toFixed(2)+" DT",
icon:<FaMoneyBill/>
}

];





return(


<div className="dashboard">


<h2>

Tableau de bord

</h2>


<p className="text-muted">

Bienvenue dans l'espace administration Ezzitouna Commercial

</p>






<div className="row">


{
cards.map((card,index)=>(


<div 
className="col-lg-4 col-md-6 mb-4"
key={index}
>


<div className="stat-card">


<div className="icon">

{card.icon}

</div>



<div>

<h6>

{card.title}

</h6>


<h2>

{card.value}

</h2>


</div>



</div>


</div>



))
}


</div>







<div className="dashboard-box">


<h4>

Produits les plus vendus

</h4>


<table className="table">


<thead>

<tr>

<th>
Produit
</th>


<th>
Quantité
</th>


</tr>


</thead>


<tbody>


{
stats.bestSellingProducts.map(
(product,index)=>(

<tr key={index}>

<td>
{product.name}
</td>


<td>

<span className="badge bg-success">

{product.quantity}

</span>

</td>


</tr>


)

)
}


</tbody>


</table>



</div>









<div className="dashboard-box mt-4">


<h4 className="text-danger">

Stock faible

</h4>



<table className="table">


<thead>

<tr>

<th>
Produit
</th>


<th>
Stock
</th>


</tr>


</thead>


<tbody>


{
stats.lowStockProducts.map(
(product,index)=>(


<tr key={index}>


<td>

{product.name}

</td>


<td>


<span className="badge bg-danger">

{product.quantity}

</span>


</td>



</tr>


)

)
}



</tbody>


</table>



</div>






</div>


);


}


export default Dashboard;