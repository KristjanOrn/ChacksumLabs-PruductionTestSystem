*****************
Quick Start Guide
*****************

For this guide we will create a simple test run that identifies the device, assigns it an ID and runs 2 tests. 
The device we will test will be a an Arduino with a demonstration scetch that you can download 
:download:`here <static/serial_test_device.zip>`. 

.. note:: In this guide, device under test will be refered to as DUT.

When you log in, you are greeted with the test runner page. This is where the tests will be run in the production environment.

.. image:: img/test_runner_page.png

Assuming this is your organization's first login, there are no devices that have been set up and no test configured. 
Let's get started using the system. The first thing to to is to create a device.

Create a new device
===================

To create and manage all your types of devices you will use the device manager tool. You can access it from the navigation menu 
at the top of your screen by going to *Tools* -> *Device Manager*. You should then be greeted with the following page.

.. image:: img/device_manager.png

To create a device simply selects the *Create New Device* button in the lower left corner of your screen a small form will appear.

.. image:: img/new_device_modal.png

Now fill in the form with the a name of the device and a range of IDs that the device will have in production. The system 
assigns the DUT an ID in production. That is when tests are executed on the Test Runner
page. The first device tested will be assigned the lowest ID and the assigned IDs will increment for each new device tested. 
The ID range of one device type will not conflict with the ID range of another device type. The device type and device ID are 
used to gather to identify the device.  You can choose whatever range of integer IDs you would like.

..note:: Currently there is only support for integer IDs. 

The figure below shows the new device form filled out. For this quick start guide we will call the device myDevice

.. image:: img/new_device_modal_data.png

Now save the new device. It will appear in the device list on the left on the screen and its configuration will be displayed.
If you make any mistake you can always edit the device

.. warning:: Be careful changing the device. It will affect all the tests and data you will have generated.
    That may or may not be what you want. 

.. image:: img/device_manager_device.png

Now that we have successfully created our first device we need to create a test config that tells the system how to execute the test. 

Create a test config
====================
The test config is what tells the system how to perform the test for you DUT. 
To create a test config we use the **Config Manager** tool. Go to navigation bar and select *Tools* and 
**Config Manager** in the drop down menu.

.. image:: img/config_manager_mydevice.png

To create a new test config select the device you want to create a test config for from the *Device* table in the left top corner and
click on the **New Config** button. This will open a form that will ask you to enter a name and changelog. Give the new config a name, 
the name is only for you. The name is not  used to identify the config. In the changelog dialog, you can optionally add some description.

.. image:: img/new_config.png

Now press the save button and you will see that the new configuration has automatically been selected in the *Config Drafts* table and a 
Configuration template has been added to the text editor. We will use the text editor to edit and write our test config.

.. image:: img/config_manager_template.png

The *Config Drafts* table lists all the test configs that are beeing worked 
on and you can select witch one you want to edit. From a draft you can releas a config that will then be displayed in the 
*Config History* table. (More about that in `Release config`_). Additionally, from the *Config History* table you can save 
a copy of the released config as draft, save changes and releases a new version. Now lets edit the template configuration 
to create a test run for ourselves Device.

.. note::  The test config written in YAML. That means that the formatting is important. The indentation needs to be consist an throughout the configuration.

setup equipment
********************
To start with we need to define and configure the equipment that will be used for the test. For our Arduino test setup, we can use the equipment config from 
the template already in the text editor.

.. code-block:: yaml
    :linenos:

    equipment:
      dut:
        baudrate: 9600
        com_type: serial
        format: shell
        usbVendorId: 6790
 
Lets dissect the above configuration. Everything under the *equipment: *block defines how the system connects and communicates with the equipment and 
DUT in the test run we are configuring. Under the *equipment: * block we define a block for each type of equipment or device we need. In the above 
configuration, we have only defined the **dut**. **dut** is the only keyword equipment name and it should be used for the DUT. The **dut** name is 
used for the identification proses to distinguish the DUT from other equipment used during the test.

.. note:: Currently the only communication type supported is *serial*. There are 2 different formats available for the serial interface, *json* and *shell*.
    For further information on the formats, take a look at the serial interface documentation. For this guide we will use the *shell* format as it is 
    Easier to setup but at the cost of less flexibility.

The parameters specified for the equipment **dut** define the communication with the equipment and how it is identified. 

**com_type**:
Defines the communication method used with the equipment. In this case, we use a serial interface. The rest of the parameters are all serial interface configurations.

**baudrate**:
Sets the baud rate of the serial communication.

**format**:
This sets the communication protocol or format that will be used on top of the serial interface. We will be using the *shell* format. See serial interface documentation.

**usbVendorId** / **usbProductId**:
These parameters are used to identify the communication interface to distinguish between connected equipment. Only one of these parameters are needed per equipment.

To get the usbProductId and usbVendorId on Windows you can open the virtual COM port properties in your device manager. Select the *Details* tab and select the *Hardware Ids*
From the drop down menu. There you will see VID for usbVendorId and PID for usbProductId as shown in the figure below.

.. image:: img/usb_ids.png


Command strings
****************

In the configuration, you can configure what device receive what command during the test execution. This is done within the command string. A command string is what you 
Write in the test config to send commands to the equipment. They have the following format.

.. code-block:: none

    equipment_name :$ message_string

Where equipment_name refers to the name defined in the equipment stage in the config. (See `setup equipment`_). The ": $" characters are used to separate the equipment name from the message string.
And the message_string is the string set over serial to the equipment specified by the equipemtn_name.

.. note:: All spaces are removed from the command string before sending the command to the device/equipment. 

Setup identificatoin
********************

The identification stage is used to get an ID from the DUT and to assign the DUT an ID. You can additionally get an ID from a sub assembly within the DUT.
Let's take a look at the template configuration and what we need to change.

.. code-block:: yaml
    :linenos:

    identify:
      dut:
        get:
          - dut:$get_id_command
        set:
          - dut:$set_id_command


Under the *identify* keyword we define each device/sub-assembly we want to get the ID from. The only mandatory device is the *dut*. It is the only device that can be assigned an ID 
during a single test run. All other devices should already have an ID assigned. If the DUT has not been assigned an ID, it should return the string "null" to indicate no ID as has been assigned.
Under each device defined in the *identify* stage, there should be a **get:** entry with a single command string. 
Only if no ID has been assigned will the *set* command be set to the device.

Optionally, you can add a setup entry to each device in the identification stage. This is a list of commands you can send to the device to prepare it for the ID set and get commands. 
Below is an example of how the setup entry is used.

.. code-block:: yaml
    :linenos:

    identify:
      dut:
        setup:
          - dut:$power_on_eeprom
          - dut:$as_many_commands_as_needed
        get:
          - dut:$get_id
        set:
          - dut:$set_id

Add a test case 
*******************

Test the new config
===================
For this step you need to have uploaded the demonstration Arduino sketch (mentioned at the beginning of the guide) to an Arduino and connect it to the computer 
you are using for this guide.

You can test your config in the config manager by pressing the *run test* button on the bottom right  if the text editor.
If you have setup the equipment like described in `Setup equipment`_ the test should start executing and the *result table*
on the right of the text editor will populate with the test results. You can click on the rows in the *resut table* to get 
more detailed information on each test stage.

TODO: Add image of the result table

Release config
==============

Using the Test Runner
======================

Viewing the results
===================