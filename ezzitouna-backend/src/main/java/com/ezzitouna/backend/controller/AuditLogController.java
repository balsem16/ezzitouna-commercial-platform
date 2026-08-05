package com.ezzitouna.backend.controller;


import com.ezzitouna.backend.entity.AuditLog;
import com.ezzitouna.backend.service.AuditLogService;


import org.springframework.web.bind.annotation.*;

import java.util.List;



@RestController
@RequestMapping("/audit")
@CrossOrigin(origins="http://localhost:5173")

public class AuditLogController {



    private final AuditLogService service;



    public AuditLogController(
            AuditLogService service
    ){

        this.service = service;

    }



    @GetMapping
    public List<AuditLog> getAll(){


        return service.getAll();

    }


}
