$(document).ready(function(){
    
    let selected_test_run;

    $('#device_table').on('click','tr', async function() {
        var data = $(this).find('td:eq(0)').text(); // get data from second cell of clicked row;  
        console.log(data);
        let result = await get_device_info(data);
        update_sidebar(result);
        $('.ui.sidebar').sidebar('show');
    });
    $('.ui.accordion').accordion();

    $('#result-table').on('click', 'tr', async function(event) {
        var data_test_run = $(this).data('test_run'); 
        var data_stage = $(this).data('test_stage');
        var result = $(this).find('td:eq(1)').text(); // get data from second cell of clicked row;
        console.log(data_test_run);
        console.log(data_stage)
        let entry;
        try{
            if(data_test_run != undefined){
                selected_test_run = data_test_run;
                entry = document.getElementById(data_test_run).style.display;
                if(entry === 'none'){
                    document.getElementById(data_test_run).style.display = "table-row";
                }else{
                    document.getElementById(data_test_run).style.display = "none";
                }
            }
            if(data_stage != undefined){
                entry = $("[data-stage_results='"+data_stage+"r']").css("display");
                if(entry === 'none'){
                    $("[data-stage_results='"+data_stage+"r']").css("display", "table-row");
                    if(result==="Failed"){
                        $("[data-stage_results='"+data_stage+"e']").css("display", "none");
                    }else{
                        $("[data-stage_results='"+data_stage+"e']").css("display", "table-row");
                    }
                }else{
                    $("[data-stage_results='"+data_stage+"r']").css("display", "none");
                    $("[data-stage_results='"+data_stage+"e']").css("display", "none");
                }
            }
        }catch(error){
            show_warning("Error", error.message)
        }
    });

    async function get_test_info(test_id){
        return new Promise((resolve)=>{
            $.ajax({
                dataType: "json",
                url: "/testing/api/report/" + test_id,
                success: function(data) {   
                    resolve(data);
                }
            });
        });
    }

    async function get_device_info(device_id){
        return new Promise((resolve)=>{
            $.ajax({
                dataType: "json",
                url: "/scanning/api/report/" + device_id,
                success: function(data) {  
                    console.log(data); 
                    resolve(data);
                }
            });
        });
    }

    async function update_sidebar(result){
        let test_report_list = result.test_ids;
        /* $("#device_id").text("Device ID: "+result['device_id'])
        $("#device_type").text(result['device_type']);
        $("#test_id").text("Test ID: "+result['test_id']);
        $("#test_date").text(result['test_date'].slice(0, -5));
        $("#conf_rev").text(+result['test_conf']);
        if(result['result']){
            $("#result").text('Passed');
        }else{
            $("#result").text('Failed');
        } */
        $("#sidebar_result_table").html("");
        let test_table_html;
        
        for(report_id of test_report_list){
            test_table_html="";
            let test_info = await get_test_info(report_id);
            let test_report = JSON.parse(test_info['report']);
            if(test_info['result']){
                test_table_html+=
                    "<tr class='positive' data-test_run='"+report_id+"'>"+
                        "<td colspan='2'>"+test_info.test_date.slice(0, -5)+"</td>"+
                        "<td colspan='1'>Passed</td>";
            }else{
                test_table_html+=
                    "<tr class='negative' data-test_run='"+report_id+"'>"+
                        "<td colspan='2'>"+test_info.test_date.slice(0, -5)+"</td>"+
                        "<td colspan='1'>Failed</td>";
            }
             test_table_html +=
                "</tr>"+
                "<tr style='display:none;' id='"+report_id+"'>"+
                "<td colspan='3'>"+
                "<table class='ui celled structured table selectable'>"+
                    "<thead>"+
                        "<tr>"+
                            "<tr>"+
                            "<th colspan='2'>Test name</th>"+
                            "<th colspan='2'>Description</th>"+
                            "<th colspan='2'>Result</th>"+
                        "</tr>"+
                    "</thead>"+
                    "<tbody id='"+report_id+"-table'>";
            /* $("#"+report_id+"-tabele").on('click', 'tr', async function(){
                var data_stage = $(this).data('test_stage'); 
                console.log(data_stage);
                entry = document.getElementById(data_stage).style.display;
                if(entry === 'none'){
                    document.getElementById(data_stage+'r').style.display = "table-row";
                    if(result==="Failed"){
                        document.getElementById(data_stage+'e').style.display = "none";
                    }else{
                        document.getElementById(data_stage+'e').style.display = "table-row";
                    }
                }else{
                    document.getElementById(data_stage+'r').style.display = "none";
                    document.getElementById(data_stage+'e').style.display = "none";
                }
            }); */
            for(stage in test_report){
                new_line = write_result_taple_entry(stage, test_report[stage], report_id);
                test_table_html += new_line;
            }
            test_table_html+=
                    "</tbody>"+
                "</table>"+
                "</td></tr>";
            $("#sidebar_result_table").append(test_table_html);

        }        
    }

    function write_result_taple_entry(stage_name, stage_result, report_id){
        let test_table_html ="";
        if(stage_name==="identify"){

            test_table_html = 
                "<tr class='positive' data-test_stage='"+report_id+"-"+stage_name+"'>"+
                    "<td colspan='2'>identify</td>"+
                    "<td colspan='2'></td>"+
                    "<td colspan='2'>Passed</td>"+
                "</tr>"+
                "<tr style='display:none;' data-stage_results='"+report_id+"-"+stage_name+"r'>"+
                    "<td colspan='6'>"+
                        "<div class='ui bulleted list'>"+
                            "<div class='item'>First test: "+stage_result['first_test']+"</div>"+
                            "<div class='item'>Device ID: "+stage_result['id']+"</div>"+
                            "<div class='item'>Runtime: "+stage_result['runtime']+" ms</div>"+
                        "</div>"+
                    "</td>"+
                "</tr>";
            return test_table_html;
        }

        if(stage_result['result']==="Passed"){
            test_table_html = test_table_html + 
            "<tr class='positive' data-test_stage='"+report_id+"-"+stage_name+"'>";
        }else{
            test_table_html = test_table_html + 
            "<tr class='negative' data-test_stage='"+report_id+"-"+stage_name+"'>"
        }
        test_table_html += 
            "<td colspan='2'>"+stage_name+"</td>"+
            "<td colspan='2'>"+stage_result['description']+"</td>";
        
        if(stage_result['result']==="Passed"){
            test_table_html = test_table_html +
                "<td colspan='2'>Passed</td></tr>";
        }else{
            test_table_html = test_table_html +
                "<td colspan='2'>Failed</td></tr>";
        }
        test_table_html += 
            "<tr style='display:none;' data-stage_results='"+report_id+"-"+stage_name+"r'>"+
                "<td colspan='3'>"+
                    "<b>Criteria</b>"+
                    "<div class='ui bulleted list'>";
        for(let criteria in stage_result['criteria']){
            test_table_html+="<div class='item'>"+criteria+": "+stage_result['criteria'][criteria]+"</div>";
        }
        test_table_html +=
                    "</div>"+
                "</td>"+
                "<td colspan='3'>"+ 
                    "<div class='ui bulleted list'>"+
                        "<div class='item'>Value: "+stage_result['val']+"</div>"+
                        "<div class='item'>Run time: "+stage_result['runtime']+"ms</div>"+
                    "</div>"+
                "</td>"+
            "</tr>"+
            "<tr style='display:none;' data-stage_results='"+report_id+"-"+stage_name+"e'>"+
                "<td colspan='6'>"+
                    stage_result['error']+
                "</td>"+
            "</tr>";
        
        return test_table_html;
    }
    function show_warning(label, msg){
        $.uiAlert({
          textHead: label, // header
          text: msg, // Text
          bgcolor: '#F2711C', // background-color
          textcolor: '#fff', // color
          position: 'bottom-right',// position . top And bottom ||  left / center / right
          icon: 'warning sign', // icon in semantic-UI
          time: 3, // time
        })
    }
});