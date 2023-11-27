*****************
Quick Start Guide
*****************

For this guid we will create a simple test run that idenyifys the device, assignes it an ID and runs 2 tests. 
The device we will test will be a an arduino with a demenstation scetch that you can download 
:download:`here <static/serial_test_device.zip>`. 

When you log in you are greaded with the test runner page. This is where the tests will be run in productions. 

.. image:: img/test_runner_page.png

Asuming this is your organizations first login, there are no devices that have been setup and no test configured. 
Lets get started using the system. The first thing to to is to create a device. 

Create a new device
===================

To create and manage all your types of devices you will use the device manager tool. You can access it from the 
navigation menu at the top of your screan by going to *Tools* -> *Device Manager*. You should then be greated by
following page.

.. image:: img/device_manager.png

To create a device simply select the *Create New Device* button in the lower left corner of your screan a small 
form will aper.

.. image:: img/new_device_modal.png

Now fill in the form with the a name of the device and a range of IDs that the device will have in production. The system 
assigns the device under test an ID in production. That is when tests are executed on the Test Runner
page. The first device tested will be assigned the lowest ID and the assigned IDs will increment for each new device tested. 
The ID range of one device type will not conflict with the ID range of a nother device type. The device type and device ID are 
used togather to identify the device. You can choose what ever range of intager IDs you would like.

..note:: Currently there is only suport for intager IDs. 

The figure below shows the new device form filed out. For this quick start guide we will call the device myDevice

.. image:: img/new_device_modal_data.png

Now save the new device. It will apear in the device list on the left on the screan and its configeration will be displayed.
If you make any mistake you can always edit the device 

.. warning:: Be cerfull changeing the device. It will affect all the tests and data you will have generated.
    That may or may not be what you want. 

.. image:: img/device_manager_device.png

Now that we have succssesfully created our first device we need to create a test config that tels the system how to execute the test. 

Create a test config
====================
The test config is what tels the system how to perform the test on you device under test. 
To create a test config we use the **Config Manager** tool. Go to navigation bar and select *Tools* and 
**Config Manager** in the dropdown menu.

.. image:: img/config_manager_mydevice.png

To create a new test config select the device you want to create a test config for from the *Device* table in the left top corner and
click on the **New Config** button. This will open a form that will ask you to enter a name and changelog. Give the new config a name, 
the name is only for you. The name is not  used to identify the config. In the changelog dialog you can optionaly add some description.

.. image:: img/new_config.png

Now press the save button and you will see that the new configeration has automaticly been selected in the *Config Drafts* table and a 
configeration template has been added to the text editor. We will use the text editor to edit and write our test config.

.. image:: img/config_manager_template.png

The *Config Drafts* table lists all the test configs that are beeing worked 
on and you can select witch one you want to edit. From a draft you can releas a config that will then be displayed in the 
*Config History* table. (More about that in `Release config`_). Additionaly from the *Config History* table you can save a copy if the 
released config as draft, save changes and releas a new version. Now lets edit the template configeration to create a test run for our 
device.

.. note::  The test config written in YAML. Tha means that the formatting is important. The indentation needs to be consistan throughout the configeration

setup equipment
********************
To start with we need to define and configure the equipment that will be used for the test. For your our arduino test setup we can use the equipment config
from the template already in the text editor.

.. code-block:: yaml
    :linenos:

    equipment:
      dut:
        baudrate: 9600
        com_type: serial
        format: shell
        usbVendorId: 6790
 
Lets disect the above configeration. Everything under the *equipment:* block defines how the system connects and communicates with the equipment and 
device under test in the test run we are configureing. Under the *equipment:* block we define a block for each equipment or device we need. In the above
configeration we have only defined the **dut**. **dut** is the only keyword equipment name and it should be used for the device under test. The **dut**
name is used for the identification proses to destinguish the DUT from other equipment used during the test.

.. note:: Currently the only comunication type supported is *serial*. There are 2 different formats available for the serial interfase, *json* and *shell*.
    For further information on the formats take a look at the serial interface documentation. For this guide we will use the *shell* format as it is 
    easyer to setup but at the cost of less flexabilaty. 

The parameters spesifyed for the equipment **dut** define the communication with the equipment and how it is identifyed. 

**com_type**:
Defines the communication method used with the equipment. In this case we use a serial interface. The rest of the parameters are all serial interface configerations.

**baudrate**:
Sets the baudrate of the serial communication.

**format**:
This sets the communication protocol or format that will be used on top of the serial interface. we will be using the *shell* format. See serial interface documentation.

**usbVendorId** / **usbProductId**:
These parameters are used to identify the communication interface to destinguish between connected equipment. Only one of these parameters are needed per equipment.

To get the usbProductId and usbVendorId on Windows you can open the virtual COM port propretys in you device manager. Select the *Details* tab and select the *Hardware Ids*
from the drop down menu. There you will see VID for usbVendorId and PID for usbProductId as shown in the figure below.

.. image:: img/usb_ids.png
        
Setup identificatoin
********************

Add a test case 
*******************

Test the new config
===================
For this step you need to have uploaded the demonstation Arduino scetch (mentioned at the begining of the guide) to an Arduino and connect it to the computer 
you are using for this guide. 

You can test your config in the config manager by pressing the *run test* button on the bottom rigth if the text editor.
If you have setup the equipment like described in `Setup equipment`_ the test should start executing and the *result table*
on the right of the text editor will populate with the test results. You can click on the rows in the *resut table* to get 
more detailde information on each test stage.

TODO: Add image of the result table

Release config
==============

Using the Test Runner
======================

Viewing the results
===================